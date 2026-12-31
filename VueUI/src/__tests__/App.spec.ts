import { describe, it, expect } from "vitest";
import { mount } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";

import AppFooter from "../components/layout/AppFooter.vue";
import { DISCORD_URL } from "@/logic/about";
import { FOOTER_SUMMARY } from "@/logic/attribution";

describe("AppFooter", () => {
  it("renders wiki attribution summary and license links", async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/about", component: { template: "<div />" } },
        { path: "/privacy", component: { template: "<div />" } },
        { path: "/terms", component: { template: "<div />" } },
        { path: "/attributions", component: { template: "<div />" } },
      ],
    });
    await router.push("/");
    await router.isReady();

    const wrapper = mount(AppFooter, {
      global: { plugins: [router] },
    });

    expect(wrapper.text()).toContain(FOOTER_SUMMARY);
    expect(wrapper.text()).toContain("About");
    expect(wrapper.text()).toContain("Discord");
    expect(wrapper.text()).toContain("Full attributions");
    expect(wrapper.find('a[href="/about"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/docs"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/privacy"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/terms"]').exists()).toBe(true);
    const discord = wrapper.find(`a[href="${DISCORD_URL}"]`);
    expect(discord.exists()).toBe(true);
    expect(discord.attributes("target")).toBe("_blank");
    expect(discord.attributes("rel")).toBe("noopener noreferrer");
    expect(wrapper.find('a[href="https://stowiki.net/"]').exists()).toBe(true);
    expect(
      wrapper
        .find('a[href="https://creativecommons.org/licenses/by-nc-sa/3.0/"]')
        .exists(),
    ).toBe(true);
    expect(wrapper.find('a[href="/attributions"]').exists()).toBe(true);
    expect(wrapper.find(".app-footer__host").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Hosted on Railway");
  });
});
