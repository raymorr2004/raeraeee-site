module.exports = function (eleventyConfig) {

    // Copy static assets directly into the generated website.
    eleventyConfig.addPassthroughCopy("website/assets");

    // Watch assets for changes during local development.
    eleventyConfig.addWatchTarget("website/assets");

    return {
        dir: {
            input: "website",
            includes: "_includes",
            output: "dist"
        },

        templateFormats: ["html", "njk", "md"],

        htmlTemplateEngine: "njk",
        markdownTemplateEngine: "njk"
    };
};