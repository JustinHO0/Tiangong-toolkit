// priority: 0
;(function () {
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    NetworkEvents.dataReceived('tiangong_load', e => {
        let player = e.player, tool = player.getMainHandItem()
        if (player.containerMenu !== player.inventoryMenu || !player.isAlive() || tool.id !== 'kubejs:chest_projector' || player.getInventory().selected !== e.data.getInt('slot')) return
        try {
            let p = global.tiangongParse(String(e.data.getString('plan')))
            let tag = new $Tag()
            tag.putString('layout', p.layout)
            tag.putString('name', p.name)
            if (p.author) tag.putString('author', p.author)
            if (p.description) tag.putString('description', p.description)
            p.slots.forEach((key, i) => { if (key) tag.putString('s' + i, key) })
            tool.getOrCreateTag().put('TiangongPlan', tag)
            player.displayClientMessage(Text.translate('tiangong.loaded', p.name), true)
        } catch (err) { player.displayClientMessage(Text.translate('tiangong.invalid'), true) }
    })
})()
