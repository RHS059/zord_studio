#include "pluginterfaces/vst/ivsteditcontroller.h"
#include "pluginterfaces/vst/ivstmessage.h"
#include "pluginterfaces/vst/ivstunits.h"
#include <string>
struct Handler : Local<IComponentHandler, IComponentHandler_iid> {
    tresult PLUGIN_API beginEdit(ParamID) override { return kResultOk; }
    tresult PLUGIN_API performEdit(ParamID, ParamValue) override { return kResultOk; }
    tresult PLUGIN_API endEdit(ParamID) override { return kResultOk; }
    tresult PLUGIN_API restartComponent(int32) override { return kResultOk; }
};
struct Programs {
    Handler handler;
    IEditController *editor = nullptr;
    IConnectionPoint *source = nullptr, *sink = nullptr;
    bool separate = false;
    void connect(IComponent *cmp, Host &host, IPluginFactory *factory) {
        if (cmp->queryInterface(IEditController_iid, (void **)&editor) != kResultOk || !editor) {
            TUID eid{};
            puts("Checking separate edit controller");
            if (cmp->getControllerClassId(eid) != kResultOk ||
                factory->createInstance(eid, IEditController_iid, (void **)&editor) != kResultOk || !editor ||
                editor->initialize(&host) != kResultOk) {
                editor = nullptr;
                puts("No edit controller");
                return;
            }
            separate = true;
        }
        printf("VST3 controller %s\n", separate ? "separate" : "combined");
        editor->setComponentHandler(&handler);
        if (separate && cmp->queryInterface(IConnectionPoint_iid, (void **)&source) == kResultOk &&
            editor->queryInterface(IConnectionPoint_iid, (void **)&sink) == kResultOk) {
            printf("Controller connect %d\n", sink->connect(source));
            printf("Component connect %d\n", source->connect(sink));
        }
    }
    void close() {
        if (!editor)
            return;
        if (source && sink) {
            source->disconnect(sink);
            sink->disconnect(source);
        }
        if (source)
            source->release();
        if (sink)
            sink->release();
        editor->setComponentHandler(nullptr);
        if (separate)
            editor->terminate();
        editor->release();
    }
};
