# 展项播放器设备接口
`gallery.program` 与 `gallery-edit.program` 是同一节目旧稿和改写稿。 `device.json` 记录显示设备能够执行的动作、每页字节数、设备可留存的页数、每个读窗口所准许的缺页读取次数和故障记录可用的字节数。等待会返回节目外部的词元。来件包含等待名、恢复值和输入步。
`createDevice(pages, profile)` 模拟终端的页读取口。 `tick(step)` 切换单调执行窗口，`get(page)` 返回副本并为实际磁盘缺页计次，`discard(page)` 释放保留位置。设备只受理合乎上限的二进制页。 `note(bytes)` 提交可传输的原始故障记录且核对上报字节数。 `events` 提供真实发生的读页、释放和上报事件。
在 Node.js 22 或 24 中执行 `npm test` 检查设备读页与上报。
