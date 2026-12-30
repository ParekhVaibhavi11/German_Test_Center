import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import * as categoriesService from '../services/categories.service.js';

export const listCategories = asyncHandler(async (req, res) => {
  const payload = await categoriesService.listCategories(req.query);
  res.json(payload);
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.createCategory(req.body);
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoriesService.updateCategory(req.params.id, req.body);
  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await categoriesService.deleteCategory(req.params.id);
  res.json({ message: 'Category deleted' });
});

export const assignCategoryTests = asyncHandler(async (req, res) => {
  await categoriesService.assignCategoryTests(req.params.id, req.body.testIds);
  res.json({ message: 'Tests assigned to category' });
});
