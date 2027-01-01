// priority: 0
;(function () {
    const $Chest = Java.loadClass('net.tigereye.chestcavity.ui.ChestCavityScreen')
    const $Slot = Java.loadClass('net.tigereye.chestcavity.ui.ChestCavitySlot')
    const $GL = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
    const id = 'kubejs:chest_projector'
    ItemEvents.tooltip(e => e.add(id, Text.translate('tiangong.use').gray()))
    let active = null
    function prepare(screen, tag) {
        let slots = screen.getMenu().slots, ghosts = []
        for (let i = 0; i < slots.size(); i++) {
            let slot = slots.get(i)
            if (!(slot instanceof $Slot)) continue
            let name = tag.getString('s' + slot.getSlotIndex())
            if (!name || !Item.exists(name)) continue
            let stack = Item.of(name)
            let sprite = Client.getItemRenderer().getModel(stack, Client.level, Client.player, 0).getParticleIcon()
            ghosts.push({slot:slot, name:name, sprite:sprite})
        }
        return {screen:screen, tag:tag, ghosts:ghosts}
    }
    global.tiangongProject = function (event) {
        let screen = event.getContainerScreen()
        if (!(screen instanceof $Chest) || !Client.player) return
        let tool = Client.player.getOffhandItem()
        if (tool.id !== id || !tool.nbt || !tool.nbt.contains('TiangongPlan')) return
        let tag = tool.nbt.getCompound('TiangongPlan')
        if (!active || active.screen !== screen || active.tag !== tag) active = prepare(screen, tag)
        let g = event.getGuiGraphics()
        g.flush()
        g.pose().pushPose()
        try {
            g.pose().translate(0, 0, 240)
            $GL.enableBlend()
            $GL.defaultBlendFunc()
            active.ghosts.forEach(ghost => {
                let slot = ghost.slot, real = slot.getItem()
                if (real.id === ghost.name) return
                let empty = real.isEmpty(), size = empty ? 16 : 10
                $GL.setShaderColor(0.65, 0.94, 1, empty ? 0.52 : 0.72)
                g.blit(slot.x + 16 - size, slot.y, 0, size, size, ghost.sprite)
            })
        } finally {
            $GL.setShaderColor(1, 1, 1, 1)
            $GL.disableBlend()
            g.pose().popPose()
        }
    }
    global.tiangongForget = screen => { if (active && active.screen === screen) active = null }
})()
