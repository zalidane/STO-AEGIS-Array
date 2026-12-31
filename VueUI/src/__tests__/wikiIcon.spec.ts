import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import WikiIcon from "@/components/shared/WikiIcon.vue";

describe("WikiIcon", () => {
  it("lazy-loads catalog art so a long collection list does not block page load", () => {
    const wrapper = mount(WikiIcon, {
      props: {
        src: "https://img.aegisarray.com/ships/Example.png",
        alt: "Example",
        size: 40,
      },
    });
    const img = wrapper.get("img");
    expect(img.attributes("loading")).toBe("lazy");
    expect(img.attributes("decoding")).toBe("async");
    expect(img.attributes("width")).toBe("40");
    expect(img.attributes("height")).toBe("40");
  });
});
