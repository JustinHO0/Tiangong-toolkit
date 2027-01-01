// priority: 110
;(function () {
    const $Layouts = Java.loadClass('net.tigereye.chestcavity.chestcavities.json.ccInvType.InventoryTypeManager')
    const $Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
    function id(s) {
        return typeof s === 'string' && s.length <= 128 && /^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(s)
    }
    function text(s, n) {
        return typeof s === 'string' && s.length <= n && !/[\x00-\x1f\x7f§]/.test(s)
    }
    global.tiangongLayout = key => id(key) ? $Layouts.InventoryTypeData.get(new $Id(key)) : null
    global.tiangongParse = raw => {
        if (!raw || raw.length > 12000) throw 'invalid'
        let p = JSON.parse(raw)
        if (!p || p.version !== 1 || !text(p.name, 48) || !p.name.trim() || !Array.isArray(p.slots)) throw 'invalid'
        if (Object.keys(p).some(k => ['version','name','layout','slots','author','description'].indexOf(k) < 0)) throw 'invalid'
        if (p.author !== undefined && !text(p.author, 32) || p.description !== undefined && !text(p.description, 160)) throw 'invalid'
        let layout = global.tiangongLayout(p.layout)
        if (!layout || p.slots.length !== layout.getSlotSize() || p.slots.length > 128) throw 'layout'
        let used = 0
        p.slots.forEach(key => {
            if (key === null) return
            if (!id(key) || key === 'minecraft:air' || !Item.exists(key)) throw 'unknown'
            used++
        })
        if (!used) throw 'empty'
        return p
    }
})()
