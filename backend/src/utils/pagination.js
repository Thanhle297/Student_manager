import { z } from "zod";

export const paginationShape = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
};

export const skipOf = ({ page, limit }) => (page - 1) * limit;

export const pageResult = (items, total, { page, limit }) => ({
  items,
  page,
  limit,
  total,
  total_pages: Math.ceil(total / limit),
});
