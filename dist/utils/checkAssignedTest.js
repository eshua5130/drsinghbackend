"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const mongoose_1 = __importDefault(require("mongoose"));
const AssignedTest_1 = __importDefault(require("../models/AssignedTest"));
const SkillResult_1 = __importDefault(require("../models/SkillResult"));
async function run() {
    await mongoose_1.default.connect(process.env.MONGO_URI || "");
    console.log("Connected to MongoDB");
    const id = "6a1fcb4c1d9bfa99699b07d5";
    if (!mongoose_1.default.Types.ObjectId.isValid(id)) {
        console.log(`Invalid ID: ${id}`);
        const first = await AssignedTest_1.default.findOne().populate("resultId");
        console.log("First assignment in DB:", JSON.stringify(first, null, 2));
        await mongoose_1.default.disconnect();
        return;
    }
    const assignment = await AssignedTest_1.default.findById(id).populate("resultId");
    console.log("Assignment:", JSON.stringify(assignment, null, 2));
    if (assignment?.resultId) {
        const result = await SkillResult_1.default.findById(assignment.resultId);
        console.log("Result:", JSON.stringify(result, null, 2));
    }
    await mongoose_1.default.disconnect();
}
run().catch(console.error);
//# sourceMappingURL=checkAssignedTest.js.map