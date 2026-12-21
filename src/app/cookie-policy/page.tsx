import LegalPage from "@/components/LegalPage";

export const metadata = { title: "Cookie 协议" };

export default function CookiePolicy() {
  return (
    <LegalPage title="Cookie 协议" updated="2026年12月21日">
      <h2>一、Cookie 是什么</h2>
      <p>Cookie 是网站写入浏览器的小型数据。浏览器会在符合条件的请求中自动附带 Cookie。另一种存储方式 localStorage 可在关闭页面后保留数据，浏览器不会随请求自动发送这些数据。</p>
      <h2>二、MiniGameHub 如何使用</h2>
      <p>当前站点不主动设置用于广告、跨站追踪或用户画像的 Cookie。《彩色配对》尝试用 localStorage 的 memoryBest 键保存最高成绩和各关记录。站内嵌入游戏的沙箱通常会阻止读写。直接打开游戏文件页面时，如果浏览器允许写入，记录没有预设到期时间，会保留到你或浏览器清除为止。这些数据仅留在你的设备上，不用于识别你。</p>
      <h2>三、第三方 Cookie</h2>
      <p>托管、网络传输或你使用的浏览器服务可能有其自身技术 Cookie，是否设置及如何处理由相应服务商决定。本站目前没有主动集成广告或分析平台。</p>
      <h2>四、管理方式</h2>
      <p>打开浏览器设置中的“隐私和安全”或“网站数据”，搜索本站域名，选择清除站点数据。仅删除 Cookie 可能不会清除本地成绩。清除后本站无法恢复记录。禁用后，部分游戏的存档或最高分功能可能无法使用，但仍可游玩其他无需存档的内容。</p>
      <h2>五、更新</h2>
      <p>若我们引入新的 Cookie 或类似技术，会在本页说明其用途，并在法律要求时请求你的同意。</p>
    </LegalPage>
  );
}
