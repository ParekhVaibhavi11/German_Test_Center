import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import * as usersService from '../services/users.service.js';

export const listUsers = asyncHandler(async (req, res) => {
  const payload = await usersService.listUsers(req.query);
  res.json(payload);
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await usersService.createUser(req.body);
  res.status(201).json({ user });
});

export const parseUsersFile = asyncHandler(async (req, res) => {
  const users = usersService.parseUsersFile(req.file?.buffer);
  res.json({ users });
});

export const bulkCreateUsers = asyncHandler(async (req, res) => {
  const payload = await usersService.bulkCreateUsers(req.body);
  res.status(201).json(payload);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await usersService.updateUserStatus(req.params.id, req.body);
  res.json({ user });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await usersService.updateUserRole(req.params.id, req.body.role);
  res.json({ user });
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await usersService.updateUser(req.params.id, req.user?.id, req.body);
  res.json({ user });
});

export const bulkUserAction = asyncHandler(async (req, res) => {
  const payload = await usersService.bulkUserAction(req.user?.id, req.body);
  res.json(payload);
});
