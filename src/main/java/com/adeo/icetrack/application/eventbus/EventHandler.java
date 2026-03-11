package com.adeo.icetrack.application.eventbus;

@FunctionalInterface
public interface EventHandler<T> {

    void handle(T event);
}
