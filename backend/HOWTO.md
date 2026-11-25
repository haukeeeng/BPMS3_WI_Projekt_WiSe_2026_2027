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


## Application

Update your **Camunda Client Credentials**

and JobWorker: **...JobType** to **jobtype** of service tasks

in `application.yml`

Start your application with the following command:

```
java -jar versicherung.jar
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

