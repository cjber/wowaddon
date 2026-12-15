import { expect, test } from "bun:test";
import { htmlToText, markdownToText } from "./text";

// CodeQL's example for an incomplete script strip: one pass removes the inner block and
// rebuilds a real <script> from the fragments on either side.
test("htmlToText removes a script tag that nested markup rebuilds", () => {
  expect(htmlToText("<scrip<script>is removed</script>t>alert(123)</script>")).toBe("");
});

test("htmlToText strips script and style blocks nested inside each other", () => {
  expect(htmlToText("<script><script>alert(1)</script></script>")).toBe("");
  expect(htmlToText("<sty<style>is removed</style>le>body{color:red}</style>")).toBe("");
});

test("htmlToText keeps the text around a removed block", () => {
  expect(htmlToText("before<script>alert(1)</script>after")).toBe("beforeafter");
});

test("markdownToText drops HTML comments a renderer hides", () => {
  expect(markdownToText("<!-- forever-core-sync -->\n- Synced ForeverCore.")).toBe(
    "- Synced ForeverCore.",
  );
  expect(markdownToText("kept <!-- a\nb --> text\n<!-- unclosed\nhidden")).toBe("kept text");
});

test("htmlToText drops HTML comments", () => {
  expect(htmlToText("<p>shown<!-- hidden --></p>")).toBe("shown");
});
