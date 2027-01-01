// priority: 0
;(function () {
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    function record(player, slot, self) {
        let request = global.tiangongPending.remove(player), tool = player.getMainHandItem()
        if (!request || request.slot !== slot || player.getInventory().selected !== slot || tool !== request.tool || tool.id !== 'kubejs:chest_projector' || !player.isAlive() || player.containerMenu !== player.inventoryMenu) return false
        let target = self || request.self ? player : player.level.getEntity(request.uuid)
        if (!(target instanceof $Living) || !target.isAlive() || (target !== player && (player.distanceToSqr(target) > 36 || !player.hasLineOfSight(target)))) return false
        let cc = target.getChestCavityInstance()
        if (!cc) return false
        let inv = cc.opened ? cc.inventory : cc.getChestCavityType().getDefaultChestCavity()
        if (!inv) return false
        let data = new $Tag()
        data.putString('layout', String(cc.getInventoryType()))
        data.putString('title', target.getName().getString())
        for (let i = 0; i < inv.getContainerSize(); i++) {
            let stack = inv.getItem(i)
            if (!stack.isEmpty()) data.putString('s' + i, String(stack.id))
        }
        tool.getOrCreateTag().put('TiangongPlan', data)
        player.displayClientMessage(Text.translate('tiangong.recorded', data.getString('title')), true)
        return true
    }
    NetworkEvents.dataReceived('tiangong_record', e => {
        if (!record(e.player, e.data.getInt('slot'), e.data.getInt('self') === 1)) e.player.displayClientMessage(Text.translate('tiangong.expired'), true)
    })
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
