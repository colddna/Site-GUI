import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./MarkdownBody.module.css";

/**
 * Renders Markdown on the server.
 * Raw HTML inside Markdown is NOT rendered (react-markdown's safe default), so
 * content files can't inject scripts. GitHub-style tables are supported.
 */
const components: Components = {
  // Wide tables scroll sideways instead of breaking the layout on phones.
  table: ({ node, ...props }) => (
    <div className={styles.tableWrap} role="region" aria-label="Table" tabIndex={0}>
      <table {...props} />
    </div>
  ),
  a: ({ node, href, ...props }) => {
    const external = href?.startsWith("http");
    return <a href={href} {...props} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} />;
  },
};

export function MarkdownBody({ markdown }: { markdown: string }) {
  return (
    <div className={styles.body}>
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {markdown}
      </Markdown>
    </div>
  );
}
