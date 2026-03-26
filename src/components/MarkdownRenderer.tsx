"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";

type Props = {
    content: string;
};

function slugHeading(value: string) {
    return value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
}

function extractNodeText(node: React.ReactNode): string {
    if (typeof node === "string") return node;
    if (typeof node === "number") return String(node);
    if (!node) return "";
    if (Array.isArray(node)) {
        return node.map((item) => extractNodeText(item)).join(" ");
    }

    if (
        typeof node === "object" &&
        "props" in node &&
        node.props &&
        typeof node.props === "object" &&
        "children" in node.props
    ) {
        return extractNodeText(node.props.children as React.ReactNode);
    }

    return "";
}

export default function MarkdownRenderer({ content }: Props) {
    return (
        <article className="prose prose-slate max-w-none prose-headings:scroll-mt-24">
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw]}
                components={{
                    h2: ({ children, ...props }) => {
                        const id = slugHeading(extractNodeText(children));
                        return (
                            <h2 id={id} {...props}>
                                {children}
                            </h2>
                        );
                    },
                    h3: ({ children, ...props }) => {
                        const id = slugHeading(extractNodeText(children));
                        return (
                            <h3 id={id} {...props}>
                                {children}
                            </h3>
                        );
                    },
                    h4: ({ children, ...props }) => {
                        const id = slugHeading(extractNodeText(children));
                        return (
                            <h4 id={id} {...props}>
                                {children}
                            </h4>
                        );
                    },
                }}
            >
                {content}
            </ReactMarkdown>
        </article>
    );
}
