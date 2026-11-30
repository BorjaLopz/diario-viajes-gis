package com.borjalopez.diarioviajes.photo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

	// En PostgreSQL, con ASC los NULL van al final: las fotos sin fecha EXIF quedan
	// detrás
	List<Photo> findByVisitIdOrderByTakenAtAscIdAsc(Long visitId);

	// UPDATE masivo: se ejecuta en la BD al momento, sin cargar las entidades
	@Modifying(flushAutomatically = true)
	@Query("update Photo p set p.cover = false where p.visit.id = :visitId and p.cover = true")
	int clearCover(@Param("visitId") Long visitId);
}