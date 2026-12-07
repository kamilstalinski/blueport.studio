import type { ReactNode } from "react";

const K = (text: string) => <span className="bp-c-key">{text}</span>;
const S = (text: string) => <span className="bp-c-str">{text}</span>;
const C = (text: string) => <span className="bp-c-com">{text}</span>;

/* a plausible WordPress front page, static: the back screen behind the build frame */
const LINES: ReactNode[] = [
  <>{C("<?php /* Template: strona główna */")}</>,
  <>{K("get_header")}();</>,
  <></>,
  <>{K("$oferta")} = {K("new")} WP_Query([</>,
  <>  {S("'post_type'")} =&gt; {S("'usluga'")},</>,
  <>  {S("'posts_per_page'")} =&gt; 3,</>,
  <>]);</>,
  <>?&gt;</>,
  <>&lt;section class={S("\"hero\"")}&gt;</>,
  <>  &lt;h1&gt;&lt;?= {K("esc_html")}({K("get_the_title")}()) ?&gt;&lt;/h1&gt;</>,
  <>  &lt;?php {K("get_template_part")}({S("'parts/cta'")}); ?&gt;</>,
  <>&lt;/section&gt;</>,
  <>&lt;?php {K("while")} ({K("$oferta")}-&gt;{K("have_posts")}()) :</>,
  <>  {K("$oferta")}-&gt;{K("the_post")}();</>,
  <>{K("endwhile")}; {K("get_footer")}();</>,
];

export function HeroCodeScreen() {
  return (
    <div className="bp-win bp-code-win" aria-hidden="true">
      <div className="bp-win-bar">
        <span className="bp-mono">front-page.php</span>
      </div>
      <pre className="bp-mono">
        {LINES.map((line, index) => (
          <span key={index} className="bp-code-line">
            <span className="bp-c-num">{index + 1}</span>
            {line}
            {"\n"}
          </span>
        ))}
      </pre>
    </div>
  );
}
