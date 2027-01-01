// priority: 1000
StartupEvents.registry('item', event => {
    event.create('kubejs:chest_lens').maxStackSize(1).texture('minecraft:item/spyglass')
    event.create('kubejs:chest_projector').maxStackSize(1).texture('minecraft:item/echo_shard')
})