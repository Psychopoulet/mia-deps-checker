// deps

    // natives
    const https = require("node:https");
    const { resolve } = require("node:path");

    // externals
    const { afterAll, beforeAll, mock } = require("bun:test");

// private

    function _delegate (namespace, name) {

        const original = namespace[name];
        let current = original;

        function wrapped (...args) {

            return current(...args);

        }

        Object.defineProperty(namespace, name, {
            "configurable": true,
            "enumerable": true,
            "get": () => {

                return wrapped;

            },
            "set": (value) => {

                current = value === wrapped ? original : value;

            }
        });

    }

    function _package (name) {

        const loaded = require(name);

        return "function" === typeof loaded ? loaded : loaded.default;

    }

    function _mockPackage (name, key) {

        const original = _package(name);

        mock.module(name, () => {

            return {
                "default": function mocked (...args) {

                    const checker = globalThis.__depsChecker;
                    const current = checker && checker[key];

                    if ("undefined" !== typeof current) {
                        return current(...args);
                    }

                    return original(...args);

                }
            };

        });

    }

    function _mockSource (relativePath, name) {

        const filename = resolve(__dirname, "..", "lib", "src", relativePath);
        const original = require(filename).default;

        mock.module(filename, () => {

            return {
                "default": function mocked (...args) {

                    const mocks = globalThis.__depsMocks;
                    const current = mocks && mocks[name];

                    if ("undefined" !== typeof current) {
                        return current(...args);
                    }

                    return original(...args);

                }
            };

        });

    }

// module

if ("undefined" === typeof globalThis.before) {

    globalThis.before = beforeAll;

}

if ("undefined" === typeof globalThis.after) {

    globalThis.after = afterAll;

}

// Named imports in lib/src keep the function they linked. Assignment in a test must update that function.
_delegate(https, "get");
_mockPackage("check-node-engine", "engine");
_mockPackage("check-version-modules", "versions");
_mockSource("utils/getRepositoriesByUser.ts", "getRepositoriesByUser");
_mockSource("utils/analyzePackageNodeEngine.ts", "analyzePackageNodeEngine");
_mockSource("utils/analyzePackageDependencies.ts", "analyzePackageDependencies");
