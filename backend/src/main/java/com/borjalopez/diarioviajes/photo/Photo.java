package com.borjalopez.diarioviajes.photo;

import java.time.Instant;
import java.time.LocalDateTime;

import org.hibernate.annotations.CreationTimestamp;
import org.locationtech.jts.geom.Point;

import com.borjalopez.diarioviajes.visit.Visit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "photo")
@Getter
@Setter
@NoArgsConstructor
public class Photo {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "visit_id")
	private Visit visit;

	private String filePath;

	private String thumbnailPath;

	private String originalFilename;

	private String mimeType;

	private Long sizeBytes;

	private Integer width;

	private Integer height;

	private Point geom;

	// Hora local del EXIF, sin zona (ver modelo de datos)
	private LocalDateTime takenAt;

	private String caption;

	// En Java sin el prefijo "is": Lombok genera isCover() / setCover()
	@Column(name = "is_cover")
	private boolean cover;

	@CreationTimestamp
	@Column(updatable = false)
	private Instant createdAt;
}