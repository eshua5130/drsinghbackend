"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_1 = __importDefault(require("./app"));
const db_1 = __importDefault(require("./config/db"));
const courseAnnouncementWorker_1 = require("./workers/courseAnnouncementWorker");
const PORT = process.env.PORT || 5000;
(0, db_1.default)().then(() => {
    (0, courseAnnouncementWorker_1.startCourseAnnouncementWorker)();
    app_1.default.listen(PORT, () => {
        console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode`);
    });
});
//# sourceMappingURL=server.js.map