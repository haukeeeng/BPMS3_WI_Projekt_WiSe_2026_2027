# Versicherung WebApp

This app was created with Bootify.io - tips on working with the code [can be found here](https://bootify.io/next-steps/).

## Prerequisites 

Java language version => 21

Camunda Cluster:

Selfmanaged:

https://docs.camunda.io/docs/self-managed/quickstart/developer-quickstart/c8run/

or dockerized (docker installation needed)

https://docs.camunda.io/docs/self-managed/quickstart/developer-quickstart/docker-compose/

Saas:

**wait to get your Credentials !!!**


## Development

Update your **Camunda Client Credentials**

and JobWorker: **...JobType** to **jobtype** of service tasks in BPMN model

in `application.yml`

## Build

The application can be built using the following command:

```
gradlew clean build
```

Start your application with the following command:

```
java -jar ./build/libs/versicherung.jar
```

Server rechable at 
[http://localhost:9090](http://localhost:9090)

## JobWorker

* getKundeJobType
```
in<- "kundennummer":""
out-> "Kunde": {"kundennummer":"","vorname":"","nachname":"","geburtsdatum":""
       ,"anschrift":"","loeschvermerk":b,"email":""
       ,"vertriebsmitarbeiter":9,"vertriebsmitarbeiterName":""
       ,"vertraege":[],"vertraegeNamen":[]}
or
errorCode-> kundeNotFound
```

* getAllKundeJobType
```
in<-
out-> "KundeList":[{"kundennummer":"","vorname":"","nachname":"","geburtsdatum":"","anschrift":""
     ,"loeschvermerk":b,"email":"","vertriebsmitarbeiter":9,"vertriebsmitarbeiterName":""
     ,"vertraege":[9],"vertraegeNamen":[{"id":9,"status":"","kundennummer":""
     ,"vertragssparte":9,"versicherungssparteName":"}]}, ...]
```

* createKundeJobType
```
in<- "vorname":"", "nachname":"", "anschrift":"", "geburtsdatum":"", "mitarbeiter":9
out-> "Kunde": {"kundennummer":"","vorname":"","nachname":"","geburtsdatum":""
       ,"anschrift":"","loeschvermerk":b,"email":""
       ,"vertriebsmitarbeiter":9,"vertriebsmitarbeiterName":""
       ,"vertraege":[],"vertraegeNamen":[]} 
```

* findeKundeJobType
```
in<- "vorname":"", "nachname":"", "geburtsdatum":""
out-> "Kunde": {"kundennummer":"","vorname":"","nachname":"","geburtsdatum":""
       ,"anschrift":"","loeschvermerk":b,"email":""
       ,"vertriebsmitarbeiter":9,"vertriebsmitarbeiterName":""
       ,"vertraege":[],"vertraegeNamen":[]} 
or
errorCode-> kundeNotFound
```

* getAllMitarbeiterJobType
```
in<-
out-> MitarbeiterList: [{"id":9,"vorname":"","nachname":"","email":""
      ,"vertragssparte":9}, ...]
   -> mitarbeiterSource: [{"label":"","value":""}, ...]
```

* getAllVersicherungssparteJobType
```
in<-
out-> versicherungssparteSource: [{"label":"","value":""}, ...]
```

* createVertragJobType
```
in<- "kundennummer":"", "sparte":9
out-> "Vertrag": {"id":9,"status":"","kundennummer":"","vertragssparte":9
       ,"versicherungssparteName":"","versicherungssparteGenehmigungPflicht":b} 
```

## Data
![Static Structure](StaticStructure.png)

## Further readings

* [Gradle user manual](https://docs.gradle.org/)  
* [Spring Boot reference](https://docs.spring.io/spring-boot/docs/current/reference/htmlsingle/)  
* [Spring Data JPA reference](https://docs.spring.io/spring-data/jpa/reference/jpa.html)
* [Thymeleaf docs](https://www.thymeleaf.org/documentation.html)  
* [Bootstrap docs](https://getbootstrap.com/docs/5.3/getting-started/introduction/)  
* [Learn Spring Boot with Thymeleaf](https://www.wimdeblauwe.com/books/taming-thymeleaf/)  
