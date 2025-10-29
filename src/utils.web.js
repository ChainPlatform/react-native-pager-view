import React from 'react';
import { StyleSheet, View } from 'react-native';

export const childrenWithOverriddenStyle = (children) => {
  return React.Children.map(children, (child) => {
    if (!child) return null;

    return React.createElement(
      View,
      { style: StyleSheet.absoluteFill, collapsable: false },
      React.cloneElement(child, {
        ...child.props,
        style: [child.props.style, StyleSheet.absoluteFill],
      })
    );
  });
};
