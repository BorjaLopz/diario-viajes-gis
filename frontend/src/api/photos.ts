import type { Photo } from "../types/photo";
import { apiRequest } from "./client";

export function fetchVisitPhotos(visitId: number): Promise<Photo[]> {
	return apiRequest<Photo[]>(`/api/visits/${visitId}/photos`);
}

export function setPhotoCover(photoId: number): Promise<Photo> {
	return apiRequest<Photo>(`/api/photos/${photoId}/cover`, { method: "PUT" });
}

export function deletePhoto(photoId: number): Promise<void> {
	return apiRequest<void>(`/api/photos/${photoId}`, { method: "DELETE" });
}

export function uploadPhoto(visitId: number, file: File): Promise<Photo> {
	const body = new FormData();
	// Mismo nombre que @RequestParam("file") en el controller
	body.append("file", file);
	return apiRequest<Photo>(`/api/visits/${visitId}/photos`, { method: "POST", body });
}
