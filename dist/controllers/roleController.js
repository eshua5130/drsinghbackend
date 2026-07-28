"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteRole = exports.updateRole = exports.createRole = exports.getRoles = void 0;
const Role_1 = __importDefault(require("../models/Role"));
// GET /api/admin/roles
const getRoles = async (_req, res) => {
    try {
        const roles = await Role_1.default.find();
        // Sort Super Admin, Director, Administrator to top
        const order = ["Super Admin", "Director", "Administrator"];
        roles.sort((a, b) => {
            const idxA = order.indexOf(a.name);
            const idxB = order.indexOf(b.name);
            if (idxA !== -1 && idxB !== -1)
                return idxA - idxB;
            if (idxA !== -1)
                return -1;
            if (idxB !== -1)
                return 1;
            return a.name.localeCompare(b.name);
        });
        // Attach usersAssigned count for each role
        const User = (await Promise.resolve().then(() => __importStar(require("../models/User")))).default;
        const rolesWithCount = await Promise.all(roles.map(async (role) => {
            const usersAssigned = await User.countDocuments({ adminRole: role._id });
            return {
                _id: role._id,
                name: role.name,
                description: role.description,
                permissions: role.permissions,
                usersAssigned,
                createdAt: role.createdAt,
                updatedAt: role.updatedAt,
            };
        }));
        res.status(200).json({ success: true, roles: rolesWithCount });
    }
    catch (error) {
        console.error("getRoles error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.getRoles = getRoles;
// POST /api/admin/roles
const createRole = async (req, res) => {
    try {
        const { name, description, permissions } = req.body;
        if (!name) {
            res.status(400).json({ success: false, message: "Role name is required" });
            return;
        }
        const existing = await Role_1.default.findOne({ name });
        if (existing) {
            res.status(409).json({ success: false, message: "A role with this name already exists" });
            return;
        }
        const role = await Role_1.default.create({
            name: name.trim(),
            description: description?.trim() ?? "",
            permissions: permissions ?? [],
        });
        res.status(201).json({ success: true, message: "Role created successfully", role });
    }
    catch (error) {
        console.error("createRole error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.createRole = createRole;
// PUT /api/admin/roles/:id
const updateRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, permissions } = req.body;
        const role = await Role_1.default.findById(id);
        if (!role) {
            res.status(404).json({ success: false, message: "Role not found" });
            return;
        }
        if (name && name !== role.name) {
            const taken = await Role_1.default.findOne({ name });
            if (taken) {
                res.status(409).json({ success: false, message: "A role with this name already exists" });
                return;
            }
            role.name = name.trim();
        }
        if (description !== undefined)
            role.description = description.trim();
        if (permissions !== undefined)
            role.permissions = permissions;
        await role.save();
        res.status(200).json({ success: true, message: "Role updated successfully", role });
    }
    catch (error) {
        console.error("updateRole error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.updateRole = updateRole;
// DELETE /api/admin/roles/:id
const deleteRole = async (req, res) => {
    try {
        const { id } = req.params;
        const role = await Role_1.default.findById(id);
        if (!role) {
            res.status(404).json({ success: false, message: "Role not found" });
            return;
        }
        // Remove role reference from all users assigned to this role
        const User = (await Promise.resolve().then(() => __importStar(require("../models/User")))).default;
        await User.updateMany({ adminRole: id }, { $unset: { adminRole: "" } });
        await role.deleteOne();
        res.status(200).json({ success: true, message: "Role deleted successfully" });
    }
    catch (error) {
        console.error("deleteRole error:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};
exports.deleteRole = deleteRole;
//# sourceMappingURL=roleController.js.map