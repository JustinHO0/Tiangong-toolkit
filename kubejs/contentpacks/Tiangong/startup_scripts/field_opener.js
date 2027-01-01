// priority: 1000
;(function () {
    const $Shield = Java.loadClass('net.minecraft.world.item.ShieldItem')
    const $Properties = Java.loadClass('net.minecraft.world.item.Item$Properties')
    const $Result = Java.loadClass('net.minecraft.world.InteractionResult')
    const $Hand = Java.loadClass('net.minecraft.world.InteractionHand')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Player = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $Air = Java.loadClass('net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickItem')
    const $Entity = Java.loadClass('net.minecraftforge.event.entity.player.PlayerInteractEvent$EntityInteract')
    const id = 'kubejs:field_chest_opener'

    StartupEvents.registry('item', event => {
        event.createCustom(id, () => new $Shield(new $Properties().durability(336)))
    })
    function operate(event, target) {
        let tool = event.getItemStack()
        if (tool.id !== id) return
        let player = event.getEntity(), hand = event.getHand()
        let main = hand === $Hand.MAIN_HAND
        event.setCancellationResult(main ? $Result.SUCCESS : $Result.FAIL)
        event.setCanceled(true)
        if (!main || !(player instanceof $Player) || player.containerMenu !== player.inventoryMenu) return
        let opener = Item.of('chestcavity:chest_opener').getItem()
        if (target) opener.openLivingEntity(tool, player, target, hand)
        else opener.use(player.level, player, hand)
    }
    NativeEvents.onEvent($Air, event => operate(event, null))
    NativeEvents.onEvent($Entity, event => {
        if (event.getTarget() instanceof $Living) operate(event, event.getTarget())
    })
})()
