package tn.arene.ms5;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

/** MS5 · Similarité — détection de soumissions identiques/proches (pgvector). */
@SpringBootApplication
@EnableFeignClients
public class Ms5VerificationApplication {

	public static void main(String[] args) {
		SpringApplication.run(Ms5VerificationApplication.class, args);
	}
}
