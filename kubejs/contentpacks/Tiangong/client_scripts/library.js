// priority: 0
;(function () {
    const $Screen = Java.loadClass('com.lowdragmc.lowdraglib2.gui.holder.ModularUIScreen')
    const $Modular = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.ModularUI')
    const $UI = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.UI')
    const $Caption = Java.loadClass('com.lowdragmc.lowdraglib2.gui.texture.TextTexture')
    const $Edit = Java.loadClass('net.minecraft.client.gui.components.EditBox')
    const $Util = Java.loadClass('net.minecraft.Util')
    let v = null
    function tr(k, a) {
        return String((a === undefined ? Text.translate('tiangong.' + k) : Text.translate('tiangong.' + k, String(a))).getString())
    }
    function directory() {
        let root = Client.gameDirectory.getCanonicalFile().toPath()
        let file = root['resolve(java.lang.String)']('tiangong/blueprints').toFile()
        if (!file.getCanonicalFile().equals(file) || !file.isDirectory() && !file.mkdirs()) throw 'io'
        return file
    }
    function recorded() {
        let tool = Client.player.getMainHandItem()
        if (tool.id !== 'kubejs:chest_projector' || !tool.nbt || !tool.nbt.contains('TiangongPlan')) throw 'empty'
        let tag = tool.nbt.getCompound('TiangongPlan'), key = String(tag.getString('layout'))
        let layout = global.tiangongLayout(key)
        if (!layout) throw 'layout'
        let p = {version:1, name:String(tag.getString('name')) || tr('current'), layout:key, slots:[]}
        ;['author','description'].forEach(k => { if (tag.contains(k)) p[k] = String(tag.getString(k)) })
        for (let i = 0; i < layout.getSlotSize(); i++) p.slots.push(String(tag.getString('s' + i)) || null)
        return global.tiangongParse(JSON.stringify(p))
    }
    function error(err) {
        let key = String(err)
        if (['io','layout','empty','unknown','invalid','exists','badname'].indexOf(key) < 0) {
            console.warn('Tiangong library: ' + err + ' line ' + err.lineNumber)
            key = 'io'
        }
        v.message = tr(key)
    }
    function select(index) {
        v.index = index
        v.plan = null
        v.message = ''
        v.labels = {}
        try {
            let p
            if (index === 0) p = recorded()
            else {
                let file = v.files[index]
                if (!file.getCanonicalFile().equals(file) || !file.isFile() || file.length() > 32768) throw 'invalid'
                let raw
                try { raw = String(JsonIO.readString(file.toPath())) } catch (err) { throw 'invalid' }
                p = global.tiangongParse(raw)
            }
            let layout = global.tiangongLayout(p.layout), need = {}, inv = Client.player.getInventory()
            let slots = [], deficits = [], count = 0, missing = 0, minX = 999, minY = 999, maxX = 0, maxY = 0
            p.slots.forEach((key, i) => {
                let pos = layout.getSlotDefinition(i), x = pos.getX(), y = pos.getY()
                minX = Math.min(minX, x); minY = Math.min(minY, y)
                maxX = Math.max(maxX, x); maxY = Math.max(maxY, y)
                if (key) { count++; need[key] = (need[key] || 0) + 1 }
                slots.push({x:x,y:y,key:key,item:key ? Item.of(key) : null})
            })
            Object.keys(need).forEach(k => { need[k] -= v.own.getInt(k) })
            for (let i = 0; i < 36; i++) {
                let item = inv.getItem(i)
                if (need[item.id] > 0) need[item.id] -= item.getCount()
            }
            let remaining = {}
            Object.keys(need).forEach(k => {
                if (need[k] <= 0) return
                remaining[k] = need[k]
                missing += need[k]
                deficits.push(String(Item.of(k).getHoverName().getString()) + ' ×' + need[k])
            })
            slots.forEach(s => {
                if (remaining[s.key] > 0) { s.lack = need[s.key]; remaining[s.key]-- }
            })
            v.deficits = deficits
            v.part = 0
            v.preview = {slots:slots,x:minX,y:minY,w:maxX-minX+18,h:maxY-minY+18,count:count,missing:missing}
            v.plan = p
        } catch (err) { error(err) }
    }
    function refresh(target) {
        v.plan = null
        v.files = [null]
        v.page = 0
        let index = 0
        try {
            let files = directory().listFiles()
            for (let i = 0; i < files.length; i++) if (/\.json$/i.test(String(files[i].getName()))) v.files.push(files[i])
            let sorted = v.files.slice(1).sort((a,b) => String(a.getName()).localeCompare(String(b.getName())))
            v.plan = null
        v.files = [null].concat(sorted)
            if (target) for (let i = 1; i < v.files.length; i++) if (target.equals(v.files[i])) index = i
            v.page = Math.floor(index / 7)
            select(index)
        } catch (err) { error(err) }
    }
    function save() {
        let p = recorded(), name = String(v.edit.getValue()).trim()
        if (!name || /[\\/:*?"<>|§\x00-\x1f]|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name)) throw 'badname'
        p.name = name
        let file = directory().toPath()['resolve(java.lang.String)'](name + '.json').toFile()
        if (!file.getCanonicalFile().equals(file) || !file.createNewFile()) throw 'exists'
        try {
            JsonIO.write(file.toPath(), JsonIO.parseRaw(JSON.stringify(p)))
            global.tiangongParse(String(JsonIO.readString(file.toPath())))
        } catch (err) { file.delete(); throw err }
        refresh(file)
        v.message = tr('saved', name)
    }
    function record() {
        let tool = Client.player.getMainHandItem()
        if (tool.nbt && tool.nbt.contains('TiangongPlan') && !v.confirm) {
            v.confirm = true
            return
        }
        Client.player.sendData('tiangong_record', {slot:v.slot})
        Client.setScreen(null)
    }
    function load() {
        if (!v.plan || !v.index) return
        Client.player.sendData('tiangong_load', {slot:v.slot,plan:JSON.stringify(v.plan)})
        Client.setScreen(null)
    }
    NetworkEvents.dataReceived('tiangong_library', e => {
        if (Client.screen || !Client.player) return
        let screen = new $Screen(new $Modular($UI.empty()), Text.of(tr('title')))
        let edit = new $Edit(Client.font, 68, 169, 155, 12, Text.of(tr('name')))
        edit.setMaxLength(48)
        edit.setBordered(false)
        v = {screen:screen, edit:edit, slot:Client.player.getInventory().selected, own:e.data, target:String(e.data.getString('target')), labels:{}, buttons:[],index:0}
        refresh(null)
        edit.setValue(v.plan ? v.plan.name : tr('current'))
        Client.setScreen(screen)
    })
    global.tiangongEnd = screen => { if (v && screen === v.screen) v = null }
    global.tiangongInput = (name, e) => {
        if (!v || e.getScreen() !== v.screen) return false
        try {
            if (name === 'MouseButtonPressed') {
                let x = (e.getMouseX()-v.x)/v.scale, y = (e.getMouseY()-v.y)/v.scale
                if (x < 7 || x >= 114 || y < 185 || y >= 201 || e.getButton() !== 0) v.confirm = false
                v.edit.setFocused(x >= 68 && x < 223 && y >= 165 && y < 181)
                if (v.edit.isFocused()) v.edit.mouseClicked(x,y,e.getButton())
                else if (e.getButton() === 0) {
                    let b = v.buttons.find(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+16)
                    if (b) b.action()
                }
                return true
            }
            if (!v.edit.isFocused()) return false
            if (name === 'CharacterTyped') v.edit.charTyped(e.getCodePoint(), e.getModifiers())
            else if (e.getKeyCode() === 256) return false
            else v.edit.keyPressed(e.getKeyCode(), e.getScanCode(), e.getModifiers())
            return true
        } catch (err) { if (v) error(err); return true }
    }
    function draw(e) {
        let g = e.getGuiGraphics(), w = v.screen.width, h = v.screen.height
        v.scale = Math.min(1,(w-4)/320,(h-4)/213)
        v.x = Math.floor((w-320*v.scale)/2); v.y = Math.floor((h-213*v.scale)/2)
        let mx = (e.getMouseX()-v.x)/v.scale, my = (e.getMouseY()-v.y)/v.scale, tip = ''
        v.buttons = []
        function label(s,x,y,width,c) {
            let key = width + '/' + c + '/' + s
            if (!v.labels[key]) v.labels[key] = $Caption.raw(Client.font.plainSubstrByWidth(s,width)).setColor(c || -1).setWidth(width)
            v.labels[key].draw(g,mx,my,x,y,width,10,0)
        }
        function button(x,y,w,s,action,selected) {
            let hover = mx >= x && mx < x+w && my >= y && my < y+16
            if (action) v.buttons.push({x:x,y:y,w:w,action:action})
            if (selected || hover && action) {
                g.fill(x+3,y+14,x+w-3,y+15,0xff71faff|0)
                g.fill(x,y+5,x+2,y+11,0xff71faff|0)
                g.fill(x+w-2,y+5,x+w,y+11,0xff71faff|0)
            }
            label(s,x+3,y+(hover && action ? 2 : 3),w-6,!action ? 0xff98adb9|0 : selected || hover ? -1 : 0xffbdfaff|0)
        }
        let phase = Date.now()/900, lift = Math.sin(phase)*2
        g.pose().pushPose()
        try {
            g.pose().translate(v.x,v.y,0); g.pose().scale(v.scale,v.scale,1)
            g.fill(9,21,311,22,0x9978efff|0)
            g.fill(116,28,117,158,0x8078efff|0)
            for (let i = 0; i < 96; i++) {
                let a = i*3.14159265/48 + phase*0.24
                let x = Math.round(216+83*Math.cos(a)), y = Math.round(89+lift+39*Math.sin(a))
                let bright = i%32 < 4
                g.fill(x,y,x+(bright ? 3 : 1),y+1,bright ? 0xffa2ffff|0 : 0x9073ecff|0)
            }
            label(tr('title'),7,6,107)
            button(120,4,83,tr('folder'),() => $Util.getPlatform().openFile(directory()))
            button(207,4,58,tr('refresh'),() => refresh(null))
            button(269,4,44,'×',() => Client.setScreen(null))
            for (let i = v.page*7; i < Math.min(v.files.length,v.page*7+7); i++) {
                let n = i
                button(7,25+i%7*17,107,i ? String(v.files[i].getName()).slice(0,-5) : tr('current'),() => select(n),i === v.index)
            }
            if (v.files.length === 1) label(tr('none'),7,58,107,0xffc3e9fa|0)
            let pages = Math.ceil(v.files.length/7)
            button(7,145,28,'<',v.page ? () => select(--v.page*7) : null)
            button(86,145,28,'>',v.page+1 < pages ? () => select(++v.page*7) : null)
            label((v.page+1)+' / '+pages,36,148,49)
            let p = v.plan, r = v.preview
            if (p) {
                label(p.name + '   [' + r.count + '/' + p.slots.length + ']',120,26,193)
                label(p.author ? tr('author', p.author) : p.layout,120,39,193,0xffc3e9fa|0)
                let scale = Math.min(1,190/r.w,77/r.h), left = 216-r.w*scale/2, top = 89+lift-r.h*scale/2
                g.pose().pushPose()
                try {
                    g.pose().translate(left,top,0); g.pose().scale(scale,scale,1)
                    r.slots.forEach(s => {
                        let x = s.x-r.x, y = s.y-r.y
                        g.fill(x,y,x+4,y+1,0x996fefff|0)
                        g.fill(x+14,y+17,x+18,y+18,0x996fefff|0)
                        if (s.item) g.renderItem(s.item,x+1,y+1)
                        if (s.lack) g.renderOutline(x,y,18,18,0xffff796a|0)
                        if (s.item && Math.floor((mx-left)/scale-x) >= 0 && (mx-left)/scale-x < 18 && (my-top)/scale-y >= 0 && (my-top)/scale-y < 18) tip = String(s.item.getHoverName().getString()) + (s.lack ? '  '+tr('need',s.lack) : '')
                    })
                } finally { g.pose().popPose() }
                label(p.description || (p.author ? p.layout : ''),120,132,193,0xffc3e9fa|0)
                if (r.missing) {
                    button(120,145,104,tr('missing',r.missing) + (v.deficits.length > 1 ? '  >' : ''),() => { v.message = ''; v.part = (v.part+1)%v.deficits.length })
                    if (!tip && !v.message) tip = (v.part+1)+'/'+v.deficits.length+'    '+v.deficits[v.part]
                } else label(tr('missing',0),120,148,104,0xff99dd99|0)
            }
            button(228,145,85,tr('load'),p && v.index ? load : null,!!(p && v.index))
            g.fill(68,180,223,181,v.edit.isFocused() ? -1 : 0xaa70f5ff|0)
            label(tr('name'),6,168,60); v.edit.render(g,mx,my,0)
            button(228,165,85,tr('save'),save)
            button(7,185,107,v.confirm ? tr('confirm') : v.target ? tr('target',v.target) : tr('self'),record,true)
            label(tip || v.message || 'tiangong/blueprints',120,188,193,0xffffdc98|0)
        } finally { g.pose().popPose() }
    }
    global.tiangongLibrary = e => {
        if (!v || e.getScreen() !== v.screen) return
        e.setCanceled(true)
        try { draw(e) } catch (err) {
            console.error('Tiangong library: ' + err + ' line ' + err.lineNumber)
            Client.setScreen(null)
        }
    }
})()
