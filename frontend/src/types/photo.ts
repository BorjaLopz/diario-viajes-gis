export interface Photo {
	id: number;
	visitId: number;
	url: string;
	// Versión reducida (2048 px) para el visor; el original solo se abre a petición
	previewUrl: string;
	thumbnailUrl: string | null;
	originalFilename: string | null;
	mimeType: string;
	sizeBytes: number | null;
	width: number | null;
	height: number | null;
	latitude: number | null;
	longitude: number | null;
	takenAt: string | null;
	caption: string | null;
	cover: boolean;
	createdAt: string;
}
