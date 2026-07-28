"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dns_1 = __importDefault(require("dns"));
// Custom DNS fallback for local networks blocking MongoDB SRV lookups
try {
    dns_1.default.setServers(["8.8.8.8", "8.8.4.4"]);
}
catch (error) {
    console.warn("Custom DNS setServers failed:", error);
}
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_1 = __importDefault(require("./app"));
const db_1 = __importDefault(require("./config/db"));
const PORT = process.env.PORT || 5000;
(0, db_1.default)().then(() => {
    app_1.default.listen(PORT, () => {
        console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
    });
});
//# sourceMappingURL=server.js.map