# 身份证前六位地区码查询 · 网页版

纯前端实现的行政区划代码查询工具，支持按省份浏览与关键词搜索。

## 使用

直接打开 `index.html` 即可，无需构建、无需服务器。

```bash
# 本地预览
python -m http.server 8899 --bind 127.0.0.1
# 浏览器访问 http://127.0.0.1:8899/
```

## 功能

- **按省浏览**：左侧 35 个省级单位，点击切换，右侧展示该省全部代码
- **关键词搜索**：支持区县名、城市名、省名、6 位代码，大小写不敏感
- **排序**：精确代码 > 代码前缀 > 区县名完全匹配 > 区县名前缀 > 模糊包含
- **快捷键**：`/` 聚焦搜索框，`Esc` 清空
- **响应式**：移动端省份列表转为横向滚动
- **深色模式**：跟随系统 `prefers-color-scheme`

## 隐私

页面为纯静态资源，**不发起任何网络请求**，不存储、不上传任何输入内容。所有数据在浏览器本地内存中处理。

## 文件

| 文件 | 说明 |
| --- | --- |
| `index.html` | 页面结构与样式 |
| `app.js` | 搜索、排序、渲染逻辑 |
| `data.js` | 区划数据（35 省 / 7,042 条），由 `id_card.csv` 生成 |
| `CNAME` | 自定义域名 |

## 数据来源

由本仓库根目录的 `id_card.csv` 生成：

```bash
python - <<'EOF'
import csv, json
rows = list(csv.reader(open('id_card.csv', encoding='utf-8', newline='')))[1:]
provs = {}
for code, name in rows:
    if code.endswith('0000'):
        provs[code] = {'code': code, 'name': name, 'items': []}
for code, name in rows:
    p = code[:2] + '0000'
    if p in provs:
        provs[p]['items'].append([code, name])
out = [provs[k] for k in sorted(provs)]
js = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
open('site/data.js', 'w', encoding='utf-8', newline='\n').write('window.REGION_DATA=' + js + ';')
EOF
```

## 免责声明

本工具仅解析身份证号码中的**公开行政区划代码**（前 6 位），不校验号码真伪、不接入任何实名核验系统。请勿用于非法用途。
