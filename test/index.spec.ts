import { env, SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";

describe("SousChef worker", () => {
	it("serves the home page on GET /", async () => {
		const response = await SELF.fetch("https://example.com/");
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toContain("text/html");
		const html = await response.text();
		expect(html).toContain("SousChef");
		expect(html).toContain('action="/parse"');
	});

	it("returns 400 on POST /parse with no recipe text", async () => {
		const form = new FormData();
		const response = await SELF.fetch("https://example.com/parse", {
			method: "POST",
			body: form,
		});
		expect(response.status).toBe(400);
		expect(await response.text()).toContain("No recipe text provided.");
	});

	it("returns 404 for missing recipes on HTML and JSON endpoints", async () => {
		const htmlRes = await SELF.fetch("https://example.com/r/missing1");
		expect(htmlRes.status).toBe(404);
		expect(await htmlRes.text()).toContain("Recipe not found");

		const jsonRes = await SELF.fetch("https://example.com/r/missing1/json");
		expect(jsonRes.status).toBe(404);
		expect(await jsonRes.json()).toEqual({ error: "Not found or expired" });
	});

	it("serves stored recipes on GET /r/:id and GET /r/:id/json", async () => {
		const recipe = {
			"@context": "https://schema.org/",
			"@type": "Recipe",
			name: "Simple Toast",
			recipeIngredient: ["2 slices bread", "1 tbsp butter"],
			recipeInstructions: [
				{ "@type": "HowToStep", name: "Toast", text: "Toast bread and spread butter." },
			],
		};
		await env.RECIPES.put("toast123", JSON.stringify(recipe));

		const htmlRes = await SELF.fetch("https://example.com/r/toast123");
		expect(htmlRes.status).toBe(200);
		const html = await htmlRes.text();
		expect(html).toContain("Simple Toast — SousChef");
		expect(html).toContain('type="application/ld+json"');

		const jsonRes = await SELF.fetch("https://example.com/r/toast123/json");
		expect(jsonRes.status).toBe(200);
		expect(jsonRes.headers.get("content-type")).toContain("application/ld+json");
		expect(await jsonRes.json()).toEqual(recipe);
	});
});
