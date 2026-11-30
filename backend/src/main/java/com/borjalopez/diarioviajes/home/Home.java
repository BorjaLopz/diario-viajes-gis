package com.borjalopez.diarioviajes.home;

import java.time.Instant;

import org.hibernate.annotations.CreationTimestamp;
import org.locationtech.jts.geom.Point;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Casa del usuario. Tabla de una sola fila: el id no se genera, siempre es {@link #SINGLE_ID}.
 */
@Entity
@Table(name = "home")
@Getter
@Setter
@NoArgsConstructor
public class Home {
	public static final short SINGLE_ID = 1;

	@Id
	private Short id;

	private String name;

	private Point geom;

	@CreationTimestamp
	@Column(updatable = false)
	private Instant createdAt;
}
