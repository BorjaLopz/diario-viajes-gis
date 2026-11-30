package com.borjalopez.diarioviajes.place;

import com.borjalopez.diarioviajes.common.ConflictException;

public class PlaceHasVisitsException extends ConflictException{

	public PlaceHasVisitsException(Long placeId) {
		super("Place " + placeId + " has visits and cannot be deleted");
	}
	
}
