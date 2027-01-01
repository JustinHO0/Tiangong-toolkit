// priority: 0
;(function () {
    const $Screen = Java.loadClass('com.lowdragmc.lowdraglib2.gui.holder.ModularUIScreen')
    const $Modular = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.ModularUI')
    const $UI = Java.loadClass('com.lowdragmc.lowdraglib2.gui.ui.UI')
    const $Caption = Java.loadClass('com.lowdragmc.lowdraglib2.gui.texture.TextTexture')
    const $Edit = Java.loadClass('net.minecraft.client.gui.components.EditBox')
    const $Util = Java.loadClass('net.minecraft.Util')
    const $Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
    const panel = new $Id('tiangong:textures/gui/library.png')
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
            v.files = [null].concat(sorted)
            if (target) for (let i = 1; i < v.files.length; i++) if (target.equals(v.files[i])) index = i
            v.page = Math.floor(index / 6)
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
    function recordSelf() { record(recordSelf) }
    function recordTarget() { record(recordTarget) }
    function record(action) {
        let tool = Client.player.getMainHandItem()
        if (tool.nbt && tool.nbt.contains('TiangongPlan') && v.confirm !== action) {
            v.confirm = action
            return
        }
        Client.player.sendData('tiangong_record', {slot:v.slot, self:action === recordSelf ? 1 : 0})
        Client.setScreen(null)
    }
    function load() {
        if (!v.plan || !v.index) return
        if (v.hasRecord && v.confirm !== load) { v.confirm = load; return }
        Client.player.sendData('tiangong_load', {slot:v.slot,plan:JSON.stringify(v.plan)})
        Client.setScreen(null)
    }
    NetworkEvents.dataReceived('tiangong_library', e => {
        if (Client.screen || !Client.player) return
        let screen = new $Screen(new $Modular($UI.empty()), Text.of(tr('title')))
        let edit = new $Edit(Client.font, 75, 139, 84, 10, Text.of(tr('name')))
        edit.setMaxLength(48)
        edit.setBordered(false)
        v = {screen:screen, edit:edit, slot:Client.player.getInventory().selected, own:e.data, target:String(e.data.getString('target')), labels:{}, buttons:[],index:0}
        refresh(null)
        v.hasRecord = !!v.plan
        edit.setValue(v.plan ? v.plan.name : tr('current'))
        Client.setScreen(screen)
    })
    global.tiangongEnd = screen => { if (v && screen === v.screen) v = null }
    global.tiangongInput = (name, e) => {
        if (!v || e.getScreen() !== v.screen) return false
        try {
            if (name === 'MouseButtonPressed') {
                let x = (e.getMouseX()-v.x)/v.scale, y = (e.getMouseY()-v.y)/v.scale
                let b = v.buttons.find(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h)
                if (!b || b.action !== v.confirm || e.getButton() !== 0) v.confirm = null
                v.edit.setFocused(x >= 70 && x < 164 && y >= 135 && y < 151)
                if (v.edit.isFocused()) v.edit.mouseClicked(x,y,e.getButton())
                else if (b && e.getButton() === 0) b.action()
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
        v.scale = Math.min(1,(w-4)/258,(h-4)/154)
        v.x = Math.floor(w/2-161*v.scale); v.y = Math.floor(h/2-89*v.scale)
        let mx = (e.getMouseX()-v.x)/v.scale, my = (e.getMouseY()-v.y)/v.scale, tip = ''
        let cyan = 0xffa4f4fb|0, dim = 0xffc1c7c8|0, amber = 0xffffcd84|0
        v.buttons = []
        function label(s,x,y,width,c) {
            let key = width + '/' + c + '/' + s
            if (!v.labels[key]) v.labels[key] = $Caption.raw(Client.font.plainSubstrByWidth(s,width)).setColor(c || -1).setWidth(width)
            v.labels[key].draw(g,mx,my,x,y,width,10,0)
            if (mx >= x && mx < x+width && my >= y && my < y+10 && Client.font.width(s) > width) tip = s
        }
        function button(x,y,w,h,s,action,selected) {
            let hover = mx >= x && mx < x+w && my >= y && my < y+h
            if (action) v.buttons.push({x:x,y:y,w:w,h:h,action:action})
            if (hover) tip = s
            if (!action) g.fill(x,y,x+w,y+h,0x80343434|0)
            else if (hover || selected) {
                g.fill(x,y,x+w,y+h,hover ? 0x475feaff|0 : 0x334ce6ff|0)
                g.fill(x,y,x+1,y+h,selected ? amber : cyan)
            }
        }
        g.pose().pushPose()
        try {
            g.pose().translate(v.x,v.y,0); g.pose().scale(v.scale,v.scale,1)
            g.blit(panel,32,25,0,0,258,129,258,129)
            label(tr('title'),58,33,63)
            let pages = Math.ceil(v.files.length/6)
            label((v.page+1)+'/'+pages,120,33,27,dim)
            for (let i = v.page*6; i < Math.min(v.files.length,v.page*6+6); i++) {
                let n = i, y = 47+i%6*12, name = i ? String(v.files[i].getName()).slice(0,-5) : tr('current')
                button(41,y,77,12,name,() => select(n),i === v.index)
                label(name,43,y+1,73,i === v.index ? cyan : -1)
            }
            if (v.files.length === 1) label(tr('none'),42,75,75,dim)
            button(123,46,21,19,tr('folder'),() => $Util.getPlatform().openFile(directory()))
            button(123,68,21,19,tr('refresh'),() => refresh(null))
            button(122,90,11,14,'<',v.page ? () => select(--v.page*6) : null)
            button(134,90,11,14,'>',v.page+1 < pages ? () => select(++v.page*6) : null)
            g.renderItem(Client.player.getMainHandItem(),125,109)
            let p = v.plan, r = v.preview
            if (p) {
                label(p.name,149,33,96,cyan)
                label(r.count+'/'+p.slots.length,246,33,37,dim)
                let scale = Math.min(1,126/r.w,58/r.h), left = 216-r.w*scale/2, top = 78+Math.sin(Date.now()/900)-r.h*scale/2
                g.pose().pushPose()
                try {
                    g.pose().translate(left,top,0); g.pose().scale(scale,scale,1)
                    r.slots.forEach(s => {
                        let x = s.x-r.x, y = s.y-r.y
                        if (s.item) g.renderItem(s.item,x+1,y+1)
                        if (s.lack) g.renderOutline(x,y,18,18,0xffff796a|0)
                        if (s.item && Math.floor((mx-left)/scale-x) >= 0 && (mx-left)/scale-x < 18 && (my-top)/scale-y >= 0 && (my-top)/scale-y < 18) tip = String(s.item.getHoverName().getString()) + (s.lack ? '  '+tr('need',s.lack) : '')
                    })
                } finally { g.pose().popPose() }
                label(p.author ? tr('author',p.author) : p.layout,149,115,75,dim)
                button(225,113,58,14,r.missing ? v.deficits[v.part] : tr('missing',0),() => {
                    if (r.missing) { v.message = ''; v.part = (v.part+1)%v.deficits.length }
                })
                label(tr('missing',r.missing),226,115,56,r.missing ? amber : 0xfface9ae|0)
            } else label(v.message,153,73,126,amber)
            let target = v.target ? tr('target',v.target) : ''
            button(48,135,16,15,tr('self'),recordSelf,v.confirm === recordSelf)
            if (target) button(166,135,69,15,target,recordTarget,v.confirm === recordTarget)
            button(239,135,15,15,tr('load'),p && v.index ? load : null,v.confirm === load)
            button(262,135,15,15,tr('save'),v.hasRecord ? save : null)
            if (v.edit.isFocused()) g.fill(73,149,161,150,cyan)
            v.edit.render(g,mx,my,0)
            if (target) label(target,166,138,69,cyan)
            if (mx >= 70 && mx < 164 && my >= 135 && my < 151) tip = tr('name')
            let status = v.confirm ? tr('confirm')+'  '+(v.confirm === recordSelf ? tr('self') : v.confirm === recordTarget ? target : tr('load')) : tip || v.message || (p && p.description) || ''
            if (status) {
                let width = Math.min(254,Client.font.width(status)+8)
                g.fill(161-width/2,157,161+width/2,171,0xde16191a|0)
                label(status,165-width/2,159,width-8,v.confirm || v.message && !tip ? amber : -1)
            }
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
