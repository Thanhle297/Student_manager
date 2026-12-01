import { api } from "./api";
import type { Options } from "../types";

export const getOptions = () => api.get<Options>("/meta/options").then((r) => r.data);
