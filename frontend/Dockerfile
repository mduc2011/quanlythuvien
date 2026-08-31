FROM nginx:alpine

# Copy toàn bộ file tĩnh ở frontend vào thư mục chứa web của Nginx
COPY . /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]