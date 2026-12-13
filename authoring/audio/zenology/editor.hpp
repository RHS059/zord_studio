#include "pluginterfaces/gui/iplugview.h"
struct Frame : Local<IPlugFrame, IPlugFrame_iid> {
    HWND parent;
    tresult PLUGIN_API resizeView(IPlugView *view, ViewRect *size) override {
        if (!view || !size || size->getWidth() <= 0 || size->getHeight() <= 0)
            return kInvalidArgument;
        SetWindowPos(parent, HWND_TOP, 0, 0, size->getWidth(), size->getHeight(), SWP_NOACTIVATE);
        return view->onSize(size);
    }
};
#include <sstream>
template <typename Fn> void showEditor(IEditController *editor, Fn interact) {
    if (!editor)
        return;
    puts("Requesting VST3 editor");
    IPlugView *v = editor->createView(ViewType::kEditor);
    if (!v) {
        puts("No editor");
        return;
    }
    if (v->isPlatformTypeSupported(kPlatformTypeHWND) != kResultTrue) {
        v->release();
        return;
    }
    ViewRect rect{0, 0, 1000, 730};
    v->getSize(&rect);
    Frame frame;
    frame.parent = CreateWindowW(L"STATIC", L"Ninja instrument", WS_VISIBLE | WS_POPUP, 0, 0, rect.getWidth(),
                                 rect.getHeight(), 0, 0, GetModuleHandleW(nullptr), 0);
    if (!frame.parent) {
        v->release();
        return;
    }
    v->setFrame(&frame);
    if (v->attached(frame.parent, kPlatformTypeHWND) == kResultTrue) {
        puts("Editor attached");
        v->getSize(&rect);
        frame.resizeView(v, &rect);
        ShowWindow(frame.parent, SW_SHOW);
        UpdateWindow(frame.parent);
        SetForegroundWindow(frame.parent);
        auto pump = [](int rounds) {
            for (int i = 0; i < rounds; i++) {
                MSG msg{};
                for (int j = 0; j < 36 && PeekMessageW(&msg, 0, 0, 0, PM_REMOVE); j++) {
                    TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }
                Sleep(20);
            }
        };
        auto image = [&]() {
            int w = 1440, h = 945;
            HDC dc = GetDC(nullptr), tmp = CreateCompatibleDC(dc);
            HBITMAP bm = CreateCompatibleBitmap(dc, w, h);
            auto old = SelectObject(tmp, bm);
            BitBlt(tmp, 0, 0, w, h, dc, 0, 0, SRCCOPY);
            SelectObject(tmp, old);
            BITMAPINFO bi{};
            auto &hd = bi.bmiHeader;
            hd.biSize = sizeof hd;
            hd.biWidth = w;
            hd.biHeight = -h;
            hd.biBitCount = 32;
            hd.biPlanes = 1;
            std::vector<uint32_t> pixels(w * h);
            if (GetDIBits(dc, bm, 0, h, pixels.data(), &bi, DIB_RGB_COLORS) == h) {
                FILE *f = fopen("view.tmp", "wb");
                if (f) {
                    fwrite(&w, 4, 1, f);
                    fwrite(&h, 4, 1, f);
                    fwrite(pixels.data(), 4, pixels.size(), f);
                    fclose(f);
                    rename("view.tmp", "editor.raw");
                }
            }
            DeleteObject(bm);
            DeleteDC(tmp);
            ReleaseDC(nullptr, dc);
        };
        auto click = [&](int x, int y, int count) {
            if (x < 0 || y < 0 || x >= 1440 || y >= 945)
                return;
            SetCursorPos(x, y);
            pump(2);
            for (int k = 0; k < count && k < 2; k++) {
                mouse_event(MOUSEEVENTF_LEFTDOWN, 0, 0, 0, 0);
                pump(2);
                mouse_event(MOUSEEVENTF_LEFTUP, 0, 0, 0, 0);
                pump(2);
            }
        };
        pump(45);
        // Open Browse in the default compact ZENOLOGY editor.
        click(141, 23, 1);
        pump(36);
        image();
        puts("Ready for music controls");
        long offset = 0;
        for (int idle = 0; idle < 6000; idle++) {
            pump(5);
            FILE *control = fopen("controls.txt", "rb");
            if (!control)
                continue;
            fseek(control, offset, SEEK_SET);
            char line[256]{};
            if (!fgets(line, sizeof line, control) || !strchr(line, '\n')) {
                fclose(control);
                continue;
            }
            offset = ftell(control);
            fclose(control);
            std::istringstream input(line);
            int cmd = -1;
            if (!(input >> cmd))
                continue;
            std::vector<int> args;
            int arg;
            while (input >> arg)
                args.push_back(arg);
            idle = 0;
            printf("Music control %d\n", cmd);
            if (cmd == 9)
                break;
            if (cmd == 1 && args.size() >= 2)
                click(args[0], args[1], args.size() > 2 ? args[2] : 1);
            if (cmd == 3)
                ShowWindow(frame.parent, SW_HIDE);
            interact(cmd, args);
            if (cmd == 3)
                ShowWindow(frame.parent, SW_SHOW);
            pump(20);
            interact(0, {});
            pump(9);
            image();
            puts("Music control finished");
        }
        v->removed();
    }
    v->setFrame(nullptr);
    v->release();
    DestroyWindow(frame.parent);
}
