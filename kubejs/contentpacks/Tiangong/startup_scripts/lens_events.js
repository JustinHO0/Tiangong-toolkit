// priority: 100
;(function () {
    const $Result = Java.loadClass('net.minecraft.world.InteractionResult')
    const $Living = Java.loadClass('net.minecraft.world.entity.LivingEntity')
    const $Player = Java.loadClass('net.minecraft.server.level.ServerPlayer')
    const $Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
    const $WeakMap = Java.loadClass('java.util.WeakHashMap')
    global.tiangongPending = new $WeakMap()
    function inspect(event, entity, air) {
        let tool = event.getItemStack()
        let record = tool.id === 'kubejs:chest_projector'
        if (!record && tool.id !== 'kubejs:chest_lens') return
        if (record && String(event.getHand()) !== 'MAIN_HAND') return
        let player = event.getEntity()
        let target = player.isShiftKeyDown() ? player : entity ? event.getTarget() : null
        if (record) {
            if (!entity && !air) return
            target = entity ? event.getTarget() : player
            if (!(target instanceof $Living)) return
            event.setCancellationResult($Result.SUCCESS)
            event.setCanceled(true)
            if (player instanceof $Player && player.containerMenu === player.inventoryMenu) {
                let message = new $Tag(), own = player.getChestCavityInstance()
                if (own) {
                    let bag = own.opened ? own.inventory : own.getChestCavityType().getDefaultChestCavity()
                    if (bag) for (let i = 0; i < bag.getContainerSize(); i++) {
                        let item = bag.getItem(i)
                        if (!item.isEmpty()) message.putInt(item.id, message.getInt(item.id) + 1)
                    }
                }
                global.tiangongPending.put(player, {self:!entity, uuid:target.uuid, slot:player.getInventory().selected, tool:player.getMainHandItem()})
                if (entity) message.putString('target', target.getName().getString())
                player.sendData('tiangong_library', message)
            }
            return
        }
        if (!(target instanceof $Living)) return
        event.setCancellationResult($Result.SUCCESS)
        event.setCanceled(true)
        if (!(player instanceof $Player) || player.containerMenu !== player.inventoryMenu) return
        let cc = target.getChestCavityInstance()
        if (!cc) return
        let inv = cc.opened ? cc.inventory : cc.getChestCavityType().getDefaultChestCavity()
        if (!inv) return
        let data = new $Tag()
        data.putString('layout', String(cc.getInventoryType()))
        data.putString('title', target.getName().getString())
        for (let i = 0; i < inv.getContainerSize(); i++) {
            let stack = inv.getItem(i)
            if (stack.isEmpty()) continue
            data.put('s' + i, stack.copy().save(new $Tag()))
        }
        player.sendData('tiangong_view', data)
    }
    ;['EntityInteractSpecific', 'EntityInteract', 'RightClickItem', 'RightClickBlock'].forEach(function (name) {
        let $Event = Java.loadClass('net.minecraftforge.event.entity.player.PlayerInteractEvent$' + name)
        NativeEvents.onEvent($Event, e => inspect(e, name.indexOf('Entity') === 0, name === 'RightClickItem'))
    })
    if (!Platform.isClientEnvironment()) return
    ;['MouseButtonPressed', 'KeyPressed', 'CharacterTyped'].forEach(name => {
        let $Input = Java.loadClass('net.minecraftforge.client.event.ScreenEvent$' + name + '$Pre')
        NativeEvents.onEvent($Input, e => {
            if (global.tiangongInput && global.tiangongInput(name, e)) e.setCanceled(true)
        })
    })
    let $Foreground = Java.loadClass('net.minecraftforge.client.event.ContainerScreenEvent$Render$Foreground')
    NativeEvents.onEvent($Foreground, e => {
        if (global.tiangongProject) global.tiangongProject(e)
    })
    let $Render = Java.loadClass('net.minecraftforge.client.event.ScreenEvent$Render$Pre')
    let $Close = Java.loadClass('net.minecraftforge.client.event.ScreenEvent$Closing')
    NativeEvents.onEvent($Render, e => {
        if (global.tiangongLibrary) global.tiangongLibrary(e)
        if (global.tiangongRender) global.tiangongRender(e)
    })
    NativeEvents.onEvent($Close, e => {
        if (global.tiangongEnd) global.tiangongEnd(e.getScreen())
        if (global.tiangongForget) global.tiangongForget(e.getScreen())
        if (global.tiangongClose) global.tiangongClose(e.getScreen())
    })
})()
