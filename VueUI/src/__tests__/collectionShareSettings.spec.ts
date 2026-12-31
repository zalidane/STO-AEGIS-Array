import { flushPromises, mount } from "@vue/test-utils";
import { createVuetify } from "vuetify";
import { describe, expect, it, vi } from "vitest";
import CollectionShareSettings from "@/components/collection/CollectionShareSettings.vue";
import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";

describe("CollectionShareSettings", () => {
  it("shows the visibility note before sharing can be turned on", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ share: null }), { status: 401 })),
    );
    const wrapper = mount(CollectionShareSettings, {
      global: { plugins: [createVuetify()] },
    });
    await flushPromises();

    const text = wrapper.text();
    expect(text).toContain(COLLECTION_SHARE_VISIBILITY_NOTE);
    expect(text).toContain("Sharing needs sign-in");
    expect(text.indexOf(COLLECTION_SHARE_VISIBILITY_NOTE)).toBeLessThan(
      text.indexOf("Sharing needs sign-in"),
    );
    expect(COLLECTION_SHARE_VISIBILITY_NOTE).toMatch(/STO game account nicknames/);
    expect(COLLECTION_SHARE_VISIBILITY_NOTE).not.toMatch(/site user account/i);
    wrapper.unmount();
  });
});
