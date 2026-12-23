import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata = { title: "Cookie 协议" };

export default function Page() {
  return (
    <LegalPage title="Cookie 协议" updated="2026年12月23日">
      <p>Cookie 是浏览器保存并随符合条件的请求发送的小型数据。MiniGameHub 使用两项必要的登录 Cookie。游客游玩无需登录，本站目前不设置广告或跨站追踪 Cookie。</p>
      <h2>一、登录时使用的 Cookie</h2>
      <p><strong>__Host-login · 10 分钟</strong>。点击登录后设置，暂存登录流程校验信息及返回地址，帮助本站确认登录结果并带你回到原页面。登录完成后该 Cookie 会自行到期。</p>
      <p><strong>__Host-player · 7 天</strong>。登录成功后设置，保存签名的玩家编号和昵称，用于识别账号、读取云存档和使用好友等功能。点击“退出登录”会清除当前浏览器的这项 Cookie。</p>
      <p>两项 Cookie 均仅通过 HTTPS 发送，网页脚本无法直接读取，并采用 SameSite=Lax 限制跨站发送。Casdoor 登录页可能另行设置自己的 Cookie。退出本站后，登录服务的会话可能仍然有效。</p>
      <h2>二、浏览器本地存储</h2>
      <p>IndexedDB 用于保存游客收藏、最近游玩时间、按会话记录的游玩时长及支持的游戏存档。登录后若提示复制游客存档，请先确认该存档属于你。确认后，本站会将所选游戏的存档上传到当前账号。</p>
      <p>《像素守夜人》等游戏可能使用 localStorage 保存本地进度、音量设置和成绩榜。《彩色配对》独立运行时也可能用它保存成绩。浏览器或嵌入页面的沙箱可能限制这些功能。</p>
      <p>这些本地数据没有预设到期时间，不会像 Cookie 一样随每次请求自动发送。同一浏览器配置下的其他使用者可能看到游客记录。</p>
      <h2>三、如何管理和清除</h2>
      <p>在浏览器的隐私设置中找到“Cookie 和网站数据”，搜索本站域名后清除站点数据。仅删除 Cookie 可能保留本地存档。清除全部站点数据会退出登录，并可能永久丢失未同步的游客记录。阻止 Cookie 会影响登录和账号功能。</p>
      <p>清理浏览器不会删除已经上传的数据。要删除单款云存档，请登录后前往<Link href="/profile">个人中心</Link>。有关其他信息的处理和删除，请参阅<Link href="/privacy-policy">隐私政策</Link>。</p>
      <h2>四、协议更新</h2>
      <p>新增存储技术或改变用途时，我们会更新本页，并在法律要求时事先征求同意。</p>
    </LegalPage>
  );
}
