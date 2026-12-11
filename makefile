build:
	docker build -t matthiasmullie/mullie.eu .
	docker run --rm -v $$(pwd)/_site:/srv/jekyll/_site matthiasmullie/mullie.eu

serve:
	docker compose up --build
