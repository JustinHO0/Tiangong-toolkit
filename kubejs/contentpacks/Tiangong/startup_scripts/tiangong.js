// priority: 1000
StartupEvents.registry('item', event => {
    event.create('kubejs:chest_lens').maxStackSize(1).texture('tiangong:item/chest_lens')
    event.create('kubejs:chest_projector').maxStackSize(1).texture('tiangong:item/chest_projector')
    event.create('kubejs:meat_mooncake').texture('tiangong:item/meat_mooncake').food(food => food.hunger(19).saturation(1).meat())
})

StartupEvents.postInit(() => {
    const $Tributes = Java.loadClass('com.github.elenterius.biomancy.api.tribute.Tributes')
    const $SimpleTribute = Java.loadClass('com.github.elenterius.biomancy.api.tribute.SimpleTribute')
    $Tributes.register(Item.of('kubejs:meat_mooncake').item, new $SimpleTribute(100, 100, 0, 0, 0, 0))
})