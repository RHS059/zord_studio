#include "pluginterfaces/base/ibstream.h"
#include "pluginterfaces/vst/ivstmessage.h"
#include <algorithm>
#include <map>
#include <string>
#include <variant>
struct Attributes final : Local<IAttributeList, IAttributeList_iid> {
    using Bytes = std::vector<unsigned char>;
    using String = std::basic_string<TChar>;
    std::map<std::string, std::variant<int64, double, String, Bytes>> items;
    uint32 PLUGIN_API release() override {
        auto n = --count;
        if (!n)
            delete this;
        return n;
    }
    template <typename T> T *get(AttrID id) {
        auto it = items.find(id);
        return it == items.end() ? nullptr : std::get_if<T>(&it->second);
    }
    tresult PLUGIN_API setInt(AttrID k, int64 value) override {
        items[k] = value;
        return kResultOk;
    }
    tresult PLUGIN_API getInt(AttrID k, int64 &value) override {
        auto p = get<int64>(k);
        if (!p)
            return kResultFalse;
        value = *p;
        return kResultOk;
    }
    tresult PLUGIN_API setFloat(AttrID k, double value) override {
        items[k] = value;
        return kResultOk;
    }
    tresult PLUGIN_API getFloat(AttrID k, double &value) override {
        auto p = get<double>(k);
        if (!p)
            return kResultFalse;
        value = *p;
        return kResultOk;
    }
    tresult PLUGIN_API setString(AttrID k, const TChar *value) override {
        items[k] = String(value);
        return kResultOk;
    }
    tresult PLUGIN_API getString(AttrID k, TChar *buf, uint32 size) override {
        auto p = get<String>(k);
        if (!p || size < sizeof(TChar))
            return kResultFalse;
        auto n = std::min(p->size(), size / sizeof(TChar) - 1);
        memcpy(buf, p->data(), n * sizeof(TChar));
        buf[n] = 0;
        return kResultOk;
    }
    tresult PLUGIN_API setBinary(AttrID k, const void *data, uint32 n) override {
        Bytes b(n);
        if (n)
            memcpy(b.data(), data, n);
        items[k] = std::move(b);
        return kResultOk;
    }
    tresult PLUGIN_API getBinary(AttrID k, const void *&data, uint32 &n) override {
        auto p = get<Bytes>(k);
        if (!p)
            return kResultFalse;
        data = p->data();
        n = p->size();
        return kResultOk;
    }
};
struct Message final : Local<IMessage, IMessage_iid> {
    Attributes *a = new Attributes;
    std::string id;
    uint32 PLUGIN_API release() override {
        auto n = --count;
        if (!n) {
            a->release();
            delete this;
        }
        return n;
    }
    FIDString PLUGIN_API getMessageID() override { return id.c_str(); }
    void PLUGIN_API setMessageID(FIDString k) override { id = k ? k : ""; }
    IAttributeList *PLUGIN_API getAttributes() override { return a; }
};
struct Stream : Local<IBStream, IBStream_iid> {
    std::vector<unsigned char> data;
    int64 pos = 0;
    static constexpr int64 cap = 32 * 1024 * 1024;
    tresult PLUGIN_API read(void *buf, int32 n, int32 *out) override {
        if (n < 0)
            return kInvalidArgument;
        auto len = std::max<int64>(0, std::min<int64>(n, int64(data.size()) - pos));
        if (len)
            memcpy(buf, data.data() + pos, len);
        pos += len;
        if (out)
            *out = len;
        return len == n ? kResultOk : kResultFalse;
    }
    tresult PLUGIN_API write(void *buf, int32 n, int32 *out) override {
        if (n < 0 || n > cap - pos)
            return kInvalidArgument;
        if (pos + n > int64(data.size()))
            data.resize(pos + n);
        if (n)
            memcpy(data.data() + pos, buf, n);
        pos += n;
        if (out)
            *out = n;
        return kResultOk;
    }
    tresult PLUGIN_API seek(int64 offset, int32 mode, int64 *out) override {
        if (mode < 0 || mode > 2 || offset < -cap || offset > cap)
            return kInvalidArgument;
        auto p = offset + (mode == 1 ? pos : mode == 2 ? int64(data.size()) : 0);
        if (p < 0 || p > cap)
            return kInvalidArgument;
        pos = p;
        if (out)
            *out = p;
        return kResultOk;
    }
    tresult PLUGIN_API tell(int64 *out) override {
        if (!out)
            return kInvalidArgument;
        *out = pos;
        return kResultOk;
    }
};
