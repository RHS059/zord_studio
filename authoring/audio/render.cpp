#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include "pluginterfaces/vst/ivstaudioprocessor.h"
#include "pluginterfaces/vst/ivstevents.h"
#include "pluginterfaces/vst/ivsthostapplication.h"
#include "pluginterfaces/vst/ivstparameterchanges.h"
#include "pluginterfaces/vst/ivstprocesscontext.h"
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstring>
#include <deque>
#include <objbase.h>
#include <vector>
#include <windows.h>
using namespace Steinberg;
using namespace Steinberg::Vst;
template <class Interface, const char *Id> struct Local : Interface {
    uint32 count = 1;
    uint32 PLUGIN_API addRef() override { return ++count; }
    uint32 PLUGIN_API release() override { return --count; }
    tresult PLUGIN_API queryInterface(const TUID iid, void **obj) override {
        *obj = nullptr;
        if (memcmp(iid, Id, 16) && memcmp(iid, FUnknown_iid, 16))
            return kNoInterface;
        *obj = static_cast<Interface *>(this);
        addRef();
        return kResultOk;
    }
};
struct Host : Local<IHostApplication, IHostApplication_iid> {
    tresult PLUGIN_API getName(String128 name) override {
        const char16_t title[] = u"Ninja Offline";
        memcpy(name, title, sizeof(title));
        return kResultOk;
    }
    tresult PLUGIN_API createInstance(TUID, TUID, void **obj) override {
        *obj = nullptr;
        return kNoInterface;
    }
};
struct NoteList : Local<IEventList, IEventList_iid> {
    std::vector<Event> events;
    int32 PLUGIN_API getEventCount() override { return int32(events.size()); }
    tresult PLUGIN_API getEvent(int32 idx, Event &e) override {
        if (idx < 0 || size_t(idx) >= events.size())
            return kInvalidArgument;
        e = events[idx];
        return kResultOk;
    }
    tresult PLUGIN_API addEvent(Event &e) override {
        events.push_back(e);
        return kResultOk;
    }
};
// The host owns these objects for the duration of a block. Instruments can
// report parameter changes even when the score has no host automation.
struct Queue : Local<IParamValueQueue, IParamValueQueue_iid> {
    ParamID id;
    std::vector<std::pair<int32, ParamValue>> points;
    explicit Queue(ParamID param) : id(param) {}
    ParamID PLUGIN_API getParameterId() override { return id; }
    int32 PLUGIN_API getPointCount() override { return int32(points.size()); }
    tresult PLUGIN_API getPoint(int32 idx, int32 &offset, ParamValue &value) override {
        if (idx < 0 || size_t(idx) >= points.size())
            return kInvalidArgument;
        offset = points[idx].first;
        value = points[idx].second;
        return kResultOk;
    }
    tresult PLUGIN_API addPoint(int32 offset, ParamValue value, int32 &idx) override {
        idx = int32(points.size());
        points.emplace_back(offset, value);
        return kResultOk;
    }
};
struct Changes : Local<IParameterChanges, IParameterChanges_iid> {
    std::deque<Queue> queues;
    int32 PLUGIN_API getParameterCount() override { return int32(queues.size()); }
    IParamValueQueue *PLUGIN_API getParameterData(int32 i) override {
        return i >= 0 && size_t(i) < queues.size() ? &queues[i] : nullptr;
    }
    IParamValueQueue *PLUGIN_API addParameterData(const ParamID &id, int32 &i) override {
        for (i = 0; i < getParameterCount(); ++i)
            if (queues[i].id == id)
                return &queues[i];
        queues.emplace_back(id);
        return &queues.back();
    }
};
static constexpr int block = 1024, rate = 48000;
#define CHECK(expr)                                                                                     \
    do {                                                                                                \
        if (!(expr)) {                                                                                  \
            fprintf(stderr, "Failure line %d %s (win %lu)\n", __LINE__, #expr, GetLastError());         \
            return 1;                                                                                   \
        }                                                                                               \
    } while (0)
int main() {
    setvbuf(stdout, nullptr, _IONBF, 0);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    Host host;
    // Resource-dependent instruments need to keep their original location.
    wchar_t path[1024];
    const auto length = GetEnvironmentVariableW(L"NINJA_INSTRUMENT", path, 1024);
    CHECK(length < 1024);
    auto lib = LoadLibraryW(length ? path : L".\\instrument.vst3");
    CHECK(lib);
    auto init = (bool(PLUGIN_API *)())GetProcAddress(lib, "InitDll");
    auto exitDLL = (bool(PLUGIN_API *)())GetProcAddress(lib, "ExitDll");
    auto factoryFn = (IPluginFactory * (PLUGIN_API *)()) GetProcAddress(lib, "GetPluginFactory");
    CHECK(factoryFn && (!init || init()));
    auto factory = factoryFn();
    CHECK(factory);
    IComponent *component = nullptr;
    for (int i = 0; i < factory->countClasses(); i++) {
        PClassInfo info{};
        if (factory->getClassInfo(i, &info) == kResultOk &&
            !strcmp(info.category, kVstAudioEffectClass)) {
            printf("Processor %s\n", info.name);
            CHECK(factory->createInstance(info.cid, IComponent_iid, (void **)&component) == kResultOk);
            break;
        }
    }
    puts("Initializing VST3 component");
    CHECK(component && component->initialize(&host) == kResultOk);
    IAudioProcessor *processor = nullptr;
    CHECK(component->queryInterface(IAudioProcessor_iid, (void **)&processor) == kResultOk);
    CHECK(processor->canProcessSampleSize(kSample32) == kResultTrue);
    BusInfo info{};
    CHECK(component->getBusInfo(kAudio, kOutput, 0, info) == kResultOk);
    CHECK(info.channelCount >= 1 && info.channelCount <= 2);
    CHECK(component->getBusCount(kEvent, kInput) >= 1);
    component->activateBus(kAudio, kOutput, 0, true);
    component->activateBus(kEvent, kInput, 0, true);
    ProcessSetup spec{kOffline, kSample32, block, rate};
    CHECK(processor->setupProcessing(spec) == kResultOk);
    puts("Activating processor");
    CHECK(component->setActive(true) == kResultOk);
    processor->setProcessing(true);
    FILE *score = fopen("score.txt", "rb");
    FILE *output = fopen("result.raw", "wb");
    int frames = 0, at = 0, note = 0, vel = 0, nNotes = 0;
    CHECK(score && output && fscanf(score, "%d", &frames) == 1 && frames > 0 && frames < 4000000);
    auto next = [&]() {
        if (fscanf(score, "%d%d%d", &at, &note, &vel) != 3)
            at = frames;
    };
    next();
    Changes params, reported;
    NoteList list, sent;
    ProcessContext ctx{};
    ctx.state = ProcessContext::kPlaying | ProcessContext::kTempoValid |
                ProcessContext::kProjectTimeMusicValid | ProcessContext::kTimeSigValid;
    ctx.tempo = 200;
    ctx.sampleRate = rate;
    ctx.timeSigNumerator = 4;
    ctx.timeSigDenominator = 4;
    float l[block], r[block], stereo[block * 2];
    float *channels[2] = {l, r};
    AudioBusBuffers bus{};
    bus.numChannels = info.channelCount;
    bus.channelBuffers32 = channels;
    ProcessData data{};
    data.inputParameterChanges = &params;
    data.outputParameterChanges = &reported;
    data.outputEvents = &sent;
    data.processMode = kOffline;
    data.symbolicSampleSize = kSample32;
    data.numOutputs = 1;
    data.outputs = &bus;
    data.inputEvents = &list;
    data.processContext = &ctx;
    double energy = 0;
    for (int start = 0; start < frames; start += block) {
        if (start % (block * 128) == 0)
            printf("Processing frame %d of %d\n", start, frames);
        ctx.projectTimeSamples = start;
        ctx.projectTimeMusic = start / 14400.;
        const int n = data.numSamples = std::min(block, frames - start);
        reported.queues.clear();
        sent.events.clear();
        list.events.clear();
        while (at < start + n) {
            CHECK(at >= start && note >= 0 && note <= 127 && vel >= 0 && vel <= 127);
            Event e{};
            e.sampleOffset = at - start;
            e.ppqPosition = at / 14400.;
            if (vel) {
                e.type = Event::kNoteOnEvent;
                e.noteOn.pitch = note;
                e.noteOn.velocity = vel / 127.f;
                e.noteOn.noteId = -1;
                ++nNotes;
            } else {
                e.type = Event::kNoteOffEvent;
                e.noteOff.pitch = note;
                e.noteOff.noteId = -1;
            }
            list.events.push_back(e);
            next();
        }
        bus.silenceFlags = 0;
        memset(l, 0, sizeof l);
        memset(r, 0, sizeof r);
        CHECK(processor->process(data) == kResultOk);
        for (int s = 0; s < n; s++) {
            const float a = l[s], b = bus.numChannels == 1 ? a : r[s];
            CHECK(std::isfinite(a) && std::isfinite(b));
            stereo[2 * s] = a;
            stereo[2 * s + 1] = b;
            energy += a * a + b * b;
        }
        CHECK(fwrite(stereo, 2 * sizeof(float), n, output) == size_t(n));
    }
    fclose(score);
    fclose(output);
    printf("rendered %d frames, %d notes, rms %.8f\n", frames, nNotes, std::sqrt(energy / (frames * 2)));
    processor->setProcessing(false);
    component->setActive(false);
    processor->release();
    component->terminate();
    component->release();
    factory->release();
    if (exitDLL)
        exitDLL();
    FreeLibrary(lib);
    CoUninitialize();
    return energy > 1e-8 ? 0 : 2;
}
