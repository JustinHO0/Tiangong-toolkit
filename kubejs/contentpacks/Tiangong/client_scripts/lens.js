// priority: 0
;(function () {
    const $Screen = Java.loadClass('com.lowdragmc.lowdraglib2.gui.holder.ModularUIScreen')
    const $Modular = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.ModularUI')
    const $UI = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.UI')
    const $Layout = Java.loadClass('net.tigereye.chestcavity.chestcavities.json.ccInvType.InventoryTypeManager')
    const $Stack = Java.loadClass('net.minecraft.world.item.ItemStack')
    const $Post = Java.loadClass('net.minecraft.client.renderer.PostChain')
    const $Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const $GL = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
    let view = null
    function release() {
        if (!view) return
        if (view.blur) view.blur.close()
        if (view.mono) view.mono.close()
        view = null
    }
    global.tiangongClose = function (screen) {
        if (view && screen === view.screen) release()
    }
    NetworkEvents.dataReceived('tiangong_view', e => {
        if (!Client.player || Client.screen) return
        release()
        let data = e.data
        let layout = $Layout.getInventoryTypeData(new $Id(data.getString('layout')))
        if (!layout) return
        let title = data.getString('title')
        let screen = new $Screen(new $Modular($UI.empty()), Text.of(title))
        let slots = []
        for (let i = 0; i < layout.getSlotSize(); i++) {
            if (!data.contains('s' + i)) continue
            let slot = layout.getSlotDefinition(i)
            slots.push({stack:$Stack.of(data.getCompound('s' + i)), x:slot.getX(), y:slot.getY()})
        }
        view = {screen:screen, title:title, layout:layout, slots:slots, start:Date.now()}
        Client.setScreen(screen)
    })
    function filter(g, v, mono) {
        if (v.failed) return
        g.flush()
        let main = Client.getMainRenderTarget()
        try {
            if (!v.mono) {
                let chain = name => new $Post(Client.getTextureManager(), Client.getResourceManager(), main, new $Id('tiangong:shaders/post/' + name + '.json'))
                v.blur = chain('soft')
                v.mono = chain('lens')
                let swap = v.mono.getTempTarget('swap')
                v.sat = v.mono.addPass('color_convolve', main, swap).getEffect().getUniform('Saturation')
                v.mono.addPass('blit', swap, main)
            }
            if (v.width !== main.width || v.height !== main.height) {
                v.blur.resize(main.width, main.height)
                v.mono.resize(main.width, main.height)
                v.width = main.width
                v.height = main.height
            }
            if (mono) v.sat.set([Math.max(0, 1 - (Date.now() - v.start) / 300)])
            $GL.disableBlend()
            $GL.disableDepthTest()
            if (mono) v.mono.process(0)
            else v.blur.process(0)
        } catch (err) {
            v.failed = true
            console.warn('Tiangong filter: ' + err)
        } finally {
            main.bindWrite(true)
            $GL.defaultBlendFunc()
            $GL.enableDepthTest()
            $GL.setShaderColor(1, 1, 1, 1)
        }
    }
    function render(e, v) {
        let g = e.getGuiGraphics(), font = Client.font, layout = v.layout
        let width = v.screen.width, height = v.screen.height
        let x = e.getMouseX(), y = e.getMouseY()
        filter(g, v, false)
        g.fillGradient(0, 0, width, height, 0x52000000, 0x87000000 | 0)
        let size = layout.getBackgroundSize(), w = size.getX(), h = size.getY()
        let scale = Math.min(1, (width - 4) / w, (height - 4) / h)
        let left = Math.floor((width - w * scale) / 2), top = Math.floor((height - h * scale) / 2)
        let mx = (x - left) / scale, my = (y - top) / scale, hover = null
        function draw(stack, sx, sy) {
            if (stack.isEmpty()) return
            g.renderItem(stack, sx, sy)
            g.renderItemDecorations(font, stack, sx, sy)
            if (mx >= sx && mx < sx + 16 && my >= sy && my < sy + 16) {
                hover = stack
                g.renderOutline(sx - 1, sy - 1, 18, 18, -1)
            }
        }
        g.pose().pushPose()
        try {
            g.pose().translate(left, top, 0)
            g.pose().scale(scale, scale, 1)
            $GL.enableBlend()
            g.blit(layout.getBackgroundTexture(), 0, 0, 0, 0, w, h)
            $GL.disableBlend()
            let label = layout.getTitlePosition()
            if (!label.isHide()) {
                if (!v.caption) {
                    let $Caption = Java.loadClass('com.lowdragmc.lowdraglib2.gui.texture.TextTexture')
                    v.caption = $Caption.raw(font.plainSubstrByWidth(v.title, w - 18)).setColor(-1).setWidth(w - 18)
                }
                v.caption.draw(g, mx, my, 9 + label.getX(), 5 + label.getY(), w - 18, 10, 0)
            }
            v.slots.forEach(s => draw(s.stack, s.x, s.y))
            let offset = layout.getPlayerInventoryPosition(), inv = Client.player.getInventory()
            for (let i = 0; i < 36; i++) {
                let row = i < 9 ? 142 : 84 + (Math.floor(i / 9) - 1) * 18
                draw(inv.getItem(i), 8 + i % 9 * 18 + offset.getX(), row + offset.getY())
            }
        } finally { g.pose().popPose() }
        if (hover) {
            let $BaseScreen = Java.loadClass('net.minecraft.client.gui.screens.Screen')
            g.renderComponentTooltip(font, $BaseScreen.getTooltipFromItem(Client, hover), x, y, hover)
        }
        filter(g, v, true)
    }
    global.tiangongRender = function (event) {
        if (!view || event.getScreen() !== view.screen || !Client.player) return
        event.setCanceled(true)
        try { render(event, view) } catch (err) {
            console.error('Tiangong render: ' + err + ' line ' + err.lineNumber)
            release()
            Client.setScreen(null)
        }
    }
})()
