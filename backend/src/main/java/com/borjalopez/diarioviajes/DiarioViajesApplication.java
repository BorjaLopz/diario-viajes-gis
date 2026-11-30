package com.borjalopez.diarioviajes;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@ConfigurationPropertiesScan
@SpringBootApplication
public class DiarioViajesApplication {

	public static void main(String[] args) {
		SpringApplication.run(DiarioViajesApplication.class, args);
	}

}
