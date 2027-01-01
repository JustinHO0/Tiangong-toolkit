# 天工开胸 · Tiangong Toolkit 1.6.4

Ribcage 独立 KubeJS 扩展。用透镜观察胸腔，用投影器保存、分享布局，再按虚影手动装配。不依赖迈达斯之王，不附带整合包或额外 JAR。

## 安装与更新

先退出游戏。需要支持 KubeLoader 内容包的 Ribcage 开发版；联机时客户端和服务端安装同一版。若用过 1.0.0，先移走 `mods/tiangong-1.0.0.jar`。

**macOS**：下载 [Tiangong-Update.command](https://raw.githubusercontent.com/JustinHO0/Tiangong-toolkit/main/Tiangong-Update.command)，替换旧脚本，放在实例根目录，与 `mods`、`kubejs` 并排。首次在该目录的终端执行 `chmod +x Tiangong-Update.command`，然后双击。需要 Git（可用 `xcode-select --install` 安装）。以后退出游戏再双击即可，无需填写地址。脚本从本仓库默认分支获取扩展，替换前将旧目录备份到 `.tiangong-update/backup.*/Tiangong`。要回退，请先移走现版，再把备份的 Tiangong 目录放回原位。

**手动安装**：从 Code → Download ZIP 下载并解压。移走旧的 `kubejs/contentpacks/Tiangong`，只复制仓库中同名目录到实例的 `kubejs/contentpacks/`。不要覆盖整个 kubejs，也不要把 ZIP 放进 mods。

确认 `kubejs/contentpacks/Tiangong/contentpack.json` 存在后重新启动游戏。更新不会替换 `tiangong/bd/` 中的个人构筑。首次打开构筑库时，若 `bd` 不存在，会将原 `tiangong/blueprints/` 文件夹改名为 `bd`，包括删除备份。若两个目录都已存在，只使用 `bd`，请自行将旧构筑移入，注意保留同名文件。

## 使用

- **肉月饼** `/give @s kubejs:meat_mooncake`：用未成型肿瘤或肿瘤填满工作台九格，可混用。手持一块右键原初摇篮即可从空喂满。自己吃恢复 10 点饥饿值，理论饱和度 20，实际受饥饿值上限限制。
- **力场开胸器** `/give @s kubejs:field_chest_opener`：主手按普通开胸器的方式使用。成功打开胸腔后，操作者自动举盾，关界面即解除。沿用盾牌的起盾时间、正面判定和可格挡伤害类型，不抵消手术本身的伤害。耐久 336，挡下不足 3 点的攻击消耗 1 点，其余按盾牌规则消耗。持续防护不消耗体力。暂无合成配方。

- **胸腔透镜** `/give @s kubejs:chest_lens`：右键生物或其他玩家，潜行右键观察自己。黑白界面只读，悬停查看说明，Esc 退出。
- **胸腔投影器** `/give @s kubejs:chest_projector`：主手右键空气打开像素构筑库，点左下角双页图标「记录自己」；右键生物或其他玩家打开后，点底部的「记录：目标名」记录对方，左下角双页图标仍只记录自己。潜行不再直接记录。已有记录时，再点一次「确认覆盖？」才替换；Esc 退出保留旧记录。放副手后用手术盒开胸，空位显示虚影，不匹配显示小图标，匹配后隐藏。
- **构筑库**：主手持投影器右键空气。左栏每页六项，文件夹下方可刷新，左右箭头翻页。底部输入导出名称；右下两个图标从左到右分别是载入所选构筑、导出手中记录。分享收到的 JSON 放到客户端 `tiangong/bd/`，刷新、预览后载入；已有记录需再点一次确认。中间的注射器表示所选构筑的胸腔类型，没有对应注射器时留空。右侧每行六件，超过四行可翻页；红色四角框标出缺件，悬停看数量。选中本地构筑后，点该行右侧垃圾桶，再点一次确认删除；点别处或退出取消。删除不影响手持记录。要恢复，在构筑目录中将 `.json.时间戳.deleted` 后缀改回 `.json`，再刷新。预览略过空槽，不改变实际投影位置。缺件数量按自己的胸腔和背包计算，不会生成或自动安装器官。

供 Organ Book 等工具对接：[文件规范](BLUEPRINT.md) · [示例 JSON](blueprint-v1.json)。