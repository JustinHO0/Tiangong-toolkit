// priority: 0
;(function () {
    const $Menu = Java.loadClass('net.tigereye.chestcavity.ui.ChestCavityScreenHandler')
    const $Hand = Java.loadClass('net.minecraft.world.InteractionHand')
    const $Open = Java.loadClass('net.minecraftforge.event.entity.player.PlayerContainerEvent$Open')
    const $Close = Java.loadClass('net.minecraftforge.event.entity.player.PlayerContainerEvent$Close')
    const $Block = Java.loadClass('net.minecraftforge.event.entity.living.ShieldBlockEvent')
    const id = 'kubejs:field_chest_opener'
    ServerEvents.tags('item', event => {
        event.add('tetrawear:energy_shield_exclude', id)
        event.add('tetrawear:energy_continuous_use_exclude', id)
    })
    NativeEvents.onEvent($Open, event => {
        let menu = event.getContainer()
        if (!(menu instanceof $Menu)) return
        let player = event.getEntity(), tool = player.getMainHandItem()
        if (tool.id !== id || player.level.isClientSide()) return
        function maintain() {
            if (player.containerMenu !== menu || !player.isAlive() || player.isRemoved() ||
                tool.isEmpty() || player.getMainHandItem() !== tool) return
            if (!player.isUsingItem() && !player.getCooldowns().isOnCooldown(tool.getItem()))
                player.startUsingItem($Hand.MAIN_HAND)
            player.server.scheduleInTicks(1, maintain)
        }
        maintain()
    })
    NativeEvents.onEvent($Close, event => {
        let player = event.getEntity()
        if (event.getContainer() instanceof $Menu && player.getUseItem().id === id)
            player.stopUsingItem()
    })
    NativeEvents.onEvent($Block, event => {
        let damage = event.getBlockedDamage()
        if (damage <= 0 || event.getOriginalBlockedDamage() >= 3 || !event.shieldTakesDamage()) return
        let player = event.getEntity(), tool = player.getUseItem()
        if (tool.id === id && player.containerMenu instanceof $Menu && !player.level.isClientSide())
            tool.hurtAndBreak(1, player, entity => entity.level.broadcastEntityEvent(entity, 47))
    })
})()
