# 网页特效与动效索引

这是按实际效果选择实现的索引，不是必须全部叠加的特效清单。

| 想达到的效果 | 代码／实施入口 | 重要约束 |
| --- | --- | --- |
| 指针深度视差 | `assets/motion-lab/motion-kit.js`，`[data-parallax]` 内各层 `data-depth` | 位移分层，离开复位；触屏保留可读静态构图 |
| 真实材质切换 | 同文件 `[data-material-pick]`，CSS `[data-material]` | 控件与预览共用状态，不能只换按钮颜色 |
| 精修前后滑块 | 同文件 `[data-compare-input]` 与 CSS `--compare` | 同内容同尺度，键盘可调，不用假前后对比 |
| 卡片翻转 | 同文件 `[data-flip]` 和 `.flip-card` | front/back 内容实际不同，背面不透字，焦点不藏入背面 |
| 滚动叙事舞台 | 同文件 `[data-scroll-story]` 和 `[data-story-step]` | 滚动与章节绑定，后续内容新增；可用章节按钮 |
| 3D产品／艺术主体 | `assets/three-stage.js` 的 `createThreeStage` | 使用项目已有 THREE；替换 build 形成题材对应几何 |
| 拖动灯光／切换表面 | 三维入口的 `setLight`／`setMaterial` 后调用 `render(time)` | 参数与画面同步，每次变化后渲染 |
| 3D跨框海报 | [posters.md](posters.md) 的分层跃出／原生三维 | 前景须透明分层；画框内背景裁切，外层主体不裁切 |
| 卡片连续重排 | 现有项目测量初末矩形后用 FLIP | 保留同一节点和焦点，不能只是替换截图 |
| 标题遮罩揭示 | 局部 overflow 盒中对完整词组做 transform | 文本默认可见，减少动态时直接到落定态 |
| 图片层叠展开 | 为前中后层指定 transform、z-index、影子与揭示次序 | 阴影与深度一致，展开带来新作品而非重复图 |
| 滚动面板接力 | sticky 容器内按进度改变面板 transform | 原层离场方向与新层入场承接，阅读段停稳 |

## 轻量例子怎么取

直接打开实验室 `index.html` 可离线查看前五种。复制 JS/CSS 到已有工程时，只挂载需要的控件及其结构；全局 `AestheticMotion.mount(root)` 会清理前次监听再挂载，`destroy()` 用于页面卸载。DOM 属性、CSS token 可换名，但引用要同步。

视差、材质预览属于 CSS 分层效果；不把它说成真实三维模型。实验室的3D翻转属于 CSS 3D。需要真实几何／灯光时取以下可选入口。

## 可选原生三维接入

项目已安装 Three.js 时，在现有构建流程中使用：

```js
import * as THREE from 'three';
import {createThreeStage} from './three-stage.js';
const stage=createThreeStage(canvas,{THREE,width:1200,height:800});
stage.setLight({x:2,y:3,z:4});
stage.setMaterial({color:'#d7a789',roughness:.24});
stage.render(0);
// 改参数后再渲染；组件卸载调用 stage.dispose()
```

导出代码视频时，width/height 应是画面中该 Canvas 的真实目标像素，时间来自当前帧，不用浏览器实时时钟。全屏4K可设3840×2160；局部区域按它的实际显示像素设置。`build({THREE,group,scene})` 可替换默认几何，不把实验室造型当作任何题材的固定主视觉。

原生三维入口需要已有 Three.js，本包不自动安装和联网。源码在无依赖环境可读取，但无法单独渲染真实3D。要截图或渲染前，先核对当前工具链和依赖实际可用。

## 参考对应关系

Hallmark 主要贡献素材、构图、记忆点与界面完成度的选择方法；MotionSites 是深度、视差、遮罩文字和滚动舞台的机制参考；本包上述运行代码独立编写。代码运行与审美认可分别记录，不能因为引用了项目名就声称已实现其全部效果。
