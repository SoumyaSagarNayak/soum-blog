import { Node, mergeAttributes } from "@tiptap/react";
import ImageExtension from "@tiptap/extension-image";

/**
 * Custom Callout Box extension (Tip / Note / Warning)
 */
export const CalloutExtension = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  addAttributes() {
    return {
      variant: {
        default: "note",
        parseHTML: (el: HTMLElement) =>
          el.getAttribute("data-callout") || "note",
        renderHTML: (attrs: Record<string, string>) => ({
          "data-callout": attrs.variant,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },

  renderHTML({
    HTMLAttributes,
  }: {
    HTMLAttributes: Record<string, unknown>;
  }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { class: "blog-callout" }),
      0,
    ];
  },
});

/**
 * Extended Image node supporting width (25%/50%/75%/100%), alignment, and caption.
 */
export const RichImageExtension = ImageExtension.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: "100%",
        parseHTML: (el: HTMLElement) =>
          el.getAttribute("data-width") || el.style.width || "100%",
        renderHTML: (attrs: Record<string, string>) => ({
          "data-width": attrs.width,
          style: `width: ${attrs.width};`,
        }),
      },
      align: {
        default: "center",
        parseHTML: (el: HTMLElement) =>
          el.getAttribute("data-align") || "center",
        renderHTML: (attrs: Record<string, string>) => ({
          "data-align": attrs.align,
        }),
      },
      caption: {
        default: "",
        parseHTML: (el: HTMLElement) =>
          el.getAttribute("data-caption") || el.getAttribute("title") || "",
        renderHTML: (attrs: Record<string, string>) =>
          attrs.caption
            ? { "data-caption": attrs.caption, title: attrs.caption }
            : {},
      },
    };
  },
});
