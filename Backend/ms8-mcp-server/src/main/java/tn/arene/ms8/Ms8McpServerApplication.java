package tn.arene.ms8;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
public class Ms8McpServerApplication {

	public static void main(String[] args) {
		SpringApplication.run(Ms8McpServerApplication.class, args);
	}
}
