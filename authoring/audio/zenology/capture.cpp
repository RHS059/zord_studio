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
#include "services.hpp"
struct Host : Local<IHostApplication, IHostApplication_iid> {
    tresult PLUGIN_API getName(String128 name) override {
        const char16_t title[] = u"Ninja Offline";
        memcpy(name, title, sizeof(title));
        return kResultOk;
    }
    tresult PLUGIN_API createInstance(TUID cid, TUID iid, void **obj) override {
        if (!memcmp(cid, IMessage_iid, 16) && !memcmp(iid, IMessage_iid, 16)) {
            *obj = static_cast<IMessage *>(new Message);
            return kResultOk;
        }
        if (!memcmp(cid, IAttributeList_iid, 16) && !memcmp(iid, IAttributeList_iid, 16)) {
            *obj = static_cast<IAttributeList *>(new Attributes);
            return kResultOk;
        }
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
#define CHECK(expr)                                                                                          \
    do {                                                                                                     \
        if (!(expr)) {                                                                                       \
            fprintf(stderr, "Failure line %d %s (win %lu)\n", __LINE__, #expr, GetLastError());              \
            return 1;                                                                                        \
        }                                                                                                    \
    } while (0)
#include "controller.hpp"
#include "editor.hpp"
int main() {
    setvbuf(stdout, nullptr, _IONBF, 0);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    Host host;
    puts("Loading plugin");
    auto lib = LoadLibraryW(L"C:\\Program Files\\Roland Cloud\\ZENOLOGY\\ZENOLOGY.vst3");
    CHECK(lib);
    puts("Checking factory");
    auto init = (bool(PLUGIN_API *)())GetProcAddress(lib, "InitDll");
    auto exitDLL = (bool(PLUGIN_API *)())GetProcAddress(lib, "ExitDll");
    auto factoryFn = (IPluginFactory * (PLUGIN_API *)()) GetProcAddress(lib, "GetPluginFactory");
    CHECK(factoryFn && (!init || init()));
    auto factory = factoryFn();
    CHECK(factory);
    puts("Listing classes");
    IComponent *component = nullptr;
    for (int i = 0; i < factory->countClasses(); i++) {
        PClassInfo info{};
        if (factory->getClassInfo(i, &info) == kResultOk && !strcmp(info.category, kVstAudioEffectClass)) {
            printf("Processor %s\n", info.name);
            CHECK(factory->createInstance(info.cid, IComponent_iid, (void **)&component) == kResultOk);
            break;
        }
    }
    puts("Initializing component");
    CHECK(component && component->initialize(&host) == kResultOk);

    puts("Getting processor");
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
    Programs programs;
    programs.connect(component, host, factory);
    CHECK(programs.editor);
    if (programs.editor && programs.separate) {
        Stream current;
        if (component->getState(&current) == kResultOk) {
            current.seek(0, 0, nullptr);
            puts("Synchronizing edit controller");
            printf("Controller state result %d\n", programs.editor->setComponentState(&current));
        }
    }
    puts("Preparing activation");
    CHECK(component->setActive(true) == kResultOk);
    puts("Starting processing");
    processor->setProcessing(true);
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
    int64 position = 0;
    // Resolve controller IDs through the installed instrument.
    auto midiCtrl = [&](int cc, int v) {
        IMidiMapping *maps = nullptr;
        if (!programs.editor ||
            programs.editor->queryInterface(IMidiMapping_iid, (void **)&maps) != kResultOk || !maps)
            return;
        ParamID id{};
        if (maps->getMidiControllerAssignment(0, 0, cc, id) == kResultOk) {
            int32 a = 0, b = 0;
            auto q = params.addParameterData(id, a);
            q->addPoint(0, v / 127., b);
        }
        maps->release();
    };
    // Each phrase note is stored separately for local arrangement.
    auto run = [&](int frames, int key, int id) -> int {
        FILE *output = nullptr;
        char path[96]{};
        if (id > 0) {
            sprintf(path, "note%d.raw", id);
            output = fopen("sample.tmp", "wb");
            CHECK(output);
        }
        double sum = 0;
        for (int start = 0; start < frames; start += block) {
            int n = data.numSamples = std::min(block, frames - start);
            ctx.projectTimeSamples = position;
            ctx.projectTimeMusic = position / 14400.;
            reported.queues.clear();
            sent.events.clear();
            list.events.clear();
            if (key >= 0)
                for (int at : {2400, 72000}) {
                    if (at < start || at >= start + n)
                        continue;
                    Event e{};
                    e.sampleOffset = at - start;
                    e.ppqPosition = (position + at - start) / 14400.;
                    if (at == 2400) {
                        e.type = Event::kNoteOnEvent;
                        e.noteOn.pitch = key;
                        e.noteOn.velocity = 105.f / 127.f;
                        e.noteOn.noteId = -1;
                    } else {
                        e.type = Event::kNoteOffEvent;
                        e.noteOff.pitch = key;
                        e.noteOff.noteId = -1;
                    }
                    list.events.push_back(e);
                }
            bus.silenceFlags = 0;
            memset(l, 0, sizeof l);
            memset(r, 0, sizeof r);
            CHECK(processor->process(data) == kResultOk);
            params.queues.clear();
            position += n;
            if (output) {
                for (int i = 0; i < n; i++) {
                    float a = l[i], b = bus.numChannels == 1 ? a : r[i];
                    CHECK(std::isfinite(a) && std::isfinite(b));
                    stereo[2 * i] = a;
                    stereo[2 * i + 1] = b;
                    sum += a * a + b * b;
                }
                CHECK(fwrite(stereo, 2 * sizeof(float), n, output) == size_t(n));
            }
        }
        if (output) {
            fclose(output);
            CHECK(rename("sample.tmp", path) == 0);
            printf("Captured %d note %d rms %.7f\n", id, key, sqrt(sum / (2 * frames)));
        }
        return 0;
    };
    // Wake the synth before opening its VST3 editor.
    CHECK(run(2048, -1, 0) == 0);
    auto interact = [&](int action, std::vector<int> args) {
        if (action == 3 && args.size() >= 2) {
            int id = args[0];
            for (size_t i = 1; i < args.size() && id < 80; i++, id++) {
                int key = args[i];
                if (key < 1 || key > 125 || id < 1)
                    break;
                midiCtrl(120, 0);
                midiCtrl(123, 0);
                if (run(2048, -1, 0) || run(96000, key, id))
                    break;
                MSG msg{};
                for (int j = 0; j < 20 && PeekMessageW(&msg, 0, 0, 0, PM_REMOVE); j++) {
                    TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
            }
        }
        if (action != 3)
            run(2048, -1, 0);
    };
    showEditor(programs.editor, interact);
    processor->setProcessing(false);
    component->setActive(false);
    programs.close();
    processor->release();
    component->terminate();
    component->release();
    factory->release();
    if (exitDLL)
        exitDLL();
    FreeLibrary(lib);
    CoUninitialize();
    return 0;
}
