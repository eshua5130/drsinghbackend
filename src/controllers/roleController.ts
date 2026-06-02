import { Response } from "express";
import Role from "../models/Role";
import { AuthRequest } from "../types";

// GET /api/admin/roles
export const getRoles = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const roles = await Role.find().sort({ createdAt: -1 });

    // Attach usersAssigned count for each role
    const User = (await import("../models/User")).default;
    const rolesWithCount = await Promise.all(
      roles.map(async (role) => {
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
      })
    );

    res.status(200).json({ success: true, roles: rolesWithCount });
  } catch (error) {
    console.error("getRoles error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// POST /api/admin/roles
export const createRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description, permissions } = req.body as {
      name: string;
      description?: string;
      permissions?: string[];
    };

    if (!name) {
      res.status(400).json({ success: false, message: "Role name is required" });
      return;
    }

    const existing = await Role.findOne({ name });
    if (existing) {
      res.status(409).json({ success: false, message: "A role with this name already exists" });
      return;
    }

    const role = await Role.create({
      name: name.trim(),
      description: description?.trim() ?? "",
      permissions: permissions ?? [],
    });

    res.status(201).json({ success: true, message: "Role created successfully", role });
  } catch (error) {
    console.error("createRole error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PUT /api/admin/roles/:id
export const updateRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, permissions } = req.body as {
      name?: string;
      description?: string;
      permissions?: string[];
    };

    const role = await Role.findById(id);
    if (!role) {
      res.status(404).json({ success: false, message: "Role not found" });
      return;
    }

    if (name && name !== role.name) {
      const taken = await Role.findOne({ name });
      if (taken) {
        res.status(409).json({ success: false, message: "A role with this name already exists" });
        return;
      }
      role.name = name.trim();
    }
    if (description !== undefined) role.description = description.trim();
    if (permissions !== undefined) role.permissions = permissions;

    await role.save();

    res.status(200).json({ success: true, message: "Role updated successfully", role });
  } catch (error) {
    console.error("updateRole error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/admin/roles/:id
export const deleteRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const role = await Role.findById(id);
    if (!role) {
      res.status(404).json({ success: false, message: "Role not found" });
      return;
    }

    // Remove role reference from all users assigned to this role
    const User = (await import("../models/User")).default;
    await User.updateMany({ adminRole: id }, { $unset: { adminRole: "" } });

    await role.deleteOne();

    res.status(200).json({ success: true, message: "Role deleted successfully" });
  } catch (error) {
    console.error("deleteRole error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
